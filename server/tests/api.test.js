import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-chalksnboard-suite-only-32ch';

const { createApp } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { User } = await import('../src/models/User.js');
const { Task } = await import('../src/models/Task.js');
const { resetQuoteCache } = await import('../src/controllers/quoteController.js');
const { env } = await import('../src/config/env.js');

let mongod;
let app;

function isoOffsetDays(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(12, 0, 0, 0);
  return d.toISOString();
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
  app = createApp();
});

after(async () => {
  await disconnectDatabase();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await Task.deleteMany({});
  await User.deleteMany({});
  resetQuoteCache();
});

describe('Health endpoint & security headers', () => {
  it('returns 200 OK with protective headers and no X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['referrer-policy'], 'strict-origin-when-cross-origin');
    assert.ok(res.headers['permissions-policy']);
  });
});

describe('Authentication API (HttpOnly cookie sessions)', () => {
  it('registers a user, hashes password, sets HttpOnly SameSite cookie, and omits token/passwordHash from JSON', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Asha Verma',
      email: 'ASHA@Example.com',
      password: 'Password123',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.token, undefined);
    assert.equal(res.body.data.user.email, 'asha@example.com');
    assert.equal(res.body.data.user.passwordHash, undefined);
    assert.equal(res.body.data.user.tokenVersion, undefined);

    const setCookie = res.headers['set-cookie']?.[0] || '';
    assert.match(setCookie, /cnb_session=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);

    const dbUser = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    assert.ok(dbUser.passwordHash.startsWith('$2'));
    assert.notEqual(dbUser.passwordHash, 'Password123');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'dup@example.com',
      password: 'Password123',
    });
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Asha Two',
      email: 'dup@example.com',
      password: 'Password123',
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.success, false);
  });

  it('validates registration fields and rejects weak passwords', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
  });

  it('logs in via HttpOnly cookie, checks /me, clears on logout, and revokes on logout-all', async () => {
    const agent = request.agent(app);
    await request(app).post('/api/auth/register').send({
      name: 'Rohan Das',
      email: 'rohan@example.com',
      password: 'Password123',
    });

    const bad = await agent.post('/api/auth/login').send({
      email: 'rohan@example.com',
      password: 'WrongPassword1',
    });
    assert.equal(bad.status, 401);

    const ok = await agent.post('/api/auth/login').send({
      email: 'rohan@example.com',
      password: 'Password123',
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.token, undefined);

    const me = await agent.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, 'rohan@example.com');

    // Keep a copy of the cookie to confirm server-side revocation via logout-all
    const savedCookie = ok.headers['set-cookie'][0].split(';')[0];

    const outAll = await agent.post('/api/auth/logout-all');
    assert.equal(outAll.status, 200);

    const replay = await request(app).get('/api/auth/me').set('Cookie', savedCookie);
    assert.equal(replay.status, 401);
  });

  it('blocks protected routes when cookie/token is missing or forged', async () => {
    const noToken = await request(app).get('/api/tasks');
    assert.equal(noToken.status, 401);

    const badCookie = await request(app)
      .get('/api/dashboard')
      .set('Cookie', 'cnb_session=invalid.jwt.token');
    assert.equal(badCookie.status, 401);
  });
});

describe('Security defenses (CSRF Origin check & NoSQL operator blocking)', () => {
  it('blocks cross-origin state-changing requests with 403', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Origin', 'https://attacker.example')
      .send({ email: 'a@b.com', password: 'Password123' });
    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it('rejects MongoDB operator keys ($ne / $gt) in JSON body with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: 'Password123' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });
});

describe('Tasks CRUD, filtering, ownership & Dashboard aggregation', () => {
  async function createAuthenticatedAgent(name, email) {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send({
      name,
      email,
      password: 'Password123',
    });
    assert.equal(res.status, 201);
    return agent;
  }

  it('performs full CRUD lifecycle and enforces strict per-user isolation', async () => {
    const agentA = await createAuthenticatedAgent('User One', 'one@example.com');
    const agentB = await createAuthenticatedAgent('User Two', 'two@example.com');

    const created = await agentA.post('/api/tasks').send({
      title: 'Write REST API tests',
      description: 'Cover auth, ownership, and dashboard stats.',
      priority: 'High',
      status: 'In Progress',
      dueDate: isoOffsetDays(2),
    });

    assert.equal(created.status, 201);
    const taskId = created.body.data.id;
    assert.equal(created.body.data.isOverdue, false);

    assert.equal((await agentB.get(`/api/tasks/${taskId}`)).status, 404);
    assert.equal((await agentB.put(`/api/tasks/${taskId}`).send({ title: 'Tampered' })).status, 404);
    assert.equal((await agentB.delete(`/api/tasks/${taskId}`)).status, 404);

    assert.equal((await agentA.get(`/api/tasks/${taskId}`)).status, 200);
    const updated = await agentA.put(`/api/tasks/${taskId}`).send({ status: 'Completed' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.status, 'Completed');

    assert.equal((await agentA.delete(`/api/tasks/${taskId}`)).status, 200);
    assert.equal((await agentA.get(`/api/tasks/${taskId}`)).status, 404);
  });

  it('computes dynamic dashboard stats and supports search, filters, and priority sort', async () => {
    const agent = await createAuthenticatedAgent('Maya Nair', 'maya@example.com');

    const fixtures = [
      { title: 'Past overdue memo', priority: 'High', status: 'Pending', dueDate: isoOffsetDays(-3) },
      { title: 'Draft wireframe spec', priority: 'Medium', status: 'In Progress', dueDate: isoOffsetDays(-1) },
      { title: 'Ship frontend bundle', priority: 'Low', status: 'Completed', dueDate: isoOffsetDays(-5) },
      { title: 'Prepare demo script', priority: 'High', status: 'Pending', dueDate: isoOffsetDays(0) },
      { title: 'Verify Postman suite', priority: 'Medium', status: 'Completed', dueDate: isoOffsetDays(4) },
    ];

    for (const item of fixtures) {
      const r = await agent.post('/api/tasks').send(item);
      assert.equal(r.status, 201);
    }

    const dash = await agent.get('/api/dashboard');
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.totalTasks, 5);
    assert.equal(dash.body.data.pendingTasks, 2);
    assert.equal(dash.body.data.inProgressTasks, 1);
    assert.equal(dash.body.data.completedTasks, 2);
    assert.equal(dash.body.data.overdueTasks, 2);
    assert.equal(dash.body.data.completionRate, 40);
    assert.deepEqual(dash.body.data.priorityBreakdown, { Low: 1, Medium: 2, High: 2 });

    assert.equal((await agent.get('/api/tasks?overdue=true')).body.count, 2);
    assert.equal((await agent.get('/api/tasks?q=wireframe')).body.count, 1);

    const prioSorted = await agent.get('/api/tasks?sort=priority&order=desc');
    assert.equal(prioSorted.body.data[0].priority, 'High');
    assert.equal(prioSorted.body.data[prioSorted.body.data.length - 1].priority, 'Low');
  });

  it('rejects malformed task IDs and empty update payloads with 400', async () => {
    const agent = await createAuthenticatedAgent('Test User', 'bad@example.com');
    assert.equal((await agent.get('/api/tasks/not-a-valid-object-id')).status, 400);

    const created = await agent.post('/api/tasks').send({
      title: 'Check empty PUT',
      dueDate: isoOffsetDays(1),
    });
    assert.equal((await agent.put(`/api/tasks/${created.body.data.id}`).send({})).status, 400);
  });
});

describe('Quote of the Day proxy endpoint', () => {
  it('normalizes and caches upstream quote responses and returns 503 when upstream fails', async () => {
    let calls = 0;
    const mockServer = http.createServer((_req, res) => {
      calls += 1;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify([{ q: 'Clarity precedes mastery.', a: 'Robin Sharma' }]));
    });
    await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
    const port = mockServer.address().port;

    const origPrimary = env.quoteApiUrl;
    const origFallback = env.quoteFallbackApiUrl;
    env.quoteApiUrl = `http://127.0.0.1:${port}/today`;
    env.quoteFallbackApiUrl = '';

    try {
      const first = await request(app).get('/api/quote');
      assert.equal(first.status, 200);
      assert.equal(first.body.cached, false);
      assert.equal(first.body.data.text, 'Clarity precedes mastery.');
      assert.equal(first.body.data.author, 'Robin Sharma');

      const second = await request(app).get('/api/quote');
      assert.equal(second.status, 200);
      assert.equal(second.body.cached, true);
      assert.equal(calls, 1);

      await new Promise((resolve) => mockServer.close(resolve));
      resetQuoteCache();
      env.quoteApiUrl = `http://127.0.0.1:${port}/down`;

      const failed = await request(app).get('/api/quote');
      assert.equal(failed.status, 503);
      assert.equal(failed.body.success, false);
    } finally {
      env.quoteApiUrl = origPrimary;
      env.quoteFallbackApiUrl = origFallback;
    }
  });
});
