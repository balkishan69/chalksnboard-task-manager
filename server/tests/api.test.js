import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-chalksnboard-suite-only';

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

describe('Health endpoint', () => {
  it('returns 200 OK with service metadata', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'chalksnboard-api');
  });
});

describe('Authentication API', () => {
  it('registers a user, hashes password with bcrypt, and omits passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Asha Verma',
      email: 'ASHA@Example.com',
      password: 'Password123',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, 'asha@example.com');
    assert.equal(res.body.data.user.passwordHash, undefined);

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

  it('logs in with valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Rohan Das',
      email: 'rohan@example.com',
      password: 'Password123',
    });

    const bad = await request(app).post('/api/auth/login').send({
      email: 'rohan@example.com',
      password: 'WrongPassword1',
    });
    assert.equal(bad.status, 401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'rohan@example.com',
      password: 'Password123',
    });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.data.token);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${ok.body.data.token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, 'rohan@example.com');
  });

  it('blocks protected routes when token is missing or invalid', async () => {
    const noToken = await request(app).get('/api/tasks');
    assert.equal(noToken.status, 401);

    const badToken = await request(app)
      .get('/api/dashboard')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badToken.status, 401);
  });
});

describe('Tasks CRUD, filtering, ownership & Dashboard aggregation', () => {
  async function createUserToken(name, email) {
    const res = await request(app).post('/api/auth/register').send({
      name,
      email,
      password: 'Password123',
    });
    return res.body.data.token;
  }

  it('performs full CRUD lifecycle and enforces strict per-user isolation', async () => {
    const tokenA = await createUserToken('User One', 'one@example.com');
    const tokenB = await createUserToken('User Two', 'two@example.com');

    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Write REST API tests',
        description: 'Cover auth, ownership, and dashboard stats.',
        priority: 'High',
        status: 'In Progress',
        dueDate: isoOffsetDays(2),
      });

    assert.equal(created.status, 201);
    const taskId = created.body.data.id;
    assert.equal(created.body.data.title, 'Write REST API tests');
    assert.equal(created.body.data.isOverdue, false);

    // User B cannot read, update, or delete User A's task
    const bGet = await request(app).get(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bGet.status, 404);
    const bPut = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Tampered' });
    assert.equal(bPut.status, 404);
    const bDel = await request(app).delete(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bDel.status, 404);

    // User A fetches, updates, and deletes
    const aGet = await request(app).get(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${tokenA}`);
    assert.equal(aGet.status, 200);

    const aPut = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Completed' });
    assert.equal(aPut.status, 200);
    assert.equal(aPut.body.data.status, 'Completed');

    const aDel = await request(app).delete(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${tokenA}`);
    assert.equal(aDel.status, 200);

    const afterDel = await request(app).get(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${tokenA}`);
    assert.equal(afterDel.status, 404);
  });

  it('computes dynamic dashboard stats and supports search, filters, and priority sort', async () => {
    const token = await createUserToken('Maya Nair', 'maya@example.com');
    const auth = `Bearer ${token}`;

    const fixtures = [
      { title: 'Past overdue memo', priority: 'High', status: 'Pending', dueDate: isoOffsetDays(-3) },
      { title: 'Draft wireframe spec', priority: 'Medium', status: 'In Progress', dueDate: isoOffsetDays(-1) },
      { title: 'Ship frontend bundle', priority: 'Low', status: 'Completed', dueDate: isoOffsetDays(-5) },
      { title: 'Prepare demo script', priority: 'High', status: 'Pending', dueDate: isoOffsetDays(0) },
      { title: 'Verify Postman suite', priority: 'Medium', status: 'Completed', dueDate: isoOffsetDays(4) },
    ];

    for (const item of fixtures) {
      const r = await request(app).post('/api/tasks').set('Authorization', auth).send(item);
      assert.equal(r.status, 201);
    }

    const dash = await request(app).get('/api/dashboard').set('Authorization', auth);
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.totalTasks, 5);
    assert.equal(dash.body.data.pendingTasks, 2);
    assert.equal(dash.body.data.inProgressTasks, 1);
    assert.equal(dash.body.data.completedTasks, 2);
    assert.equal(dash.body.data.overdueTasks, 2); // -3d Pending, -1d In Progress (not -5d Completed, not today)
    assert.equal(dash.body.data.completionRate, 40);
    assert.deepEqual(dash.body.data.priorityBreakdown, { Low: 1, Medium: 2, High: 2 });

    const overdueList = await request(app).get('/api/tasks?overdue=true').set('Authorization', auth);
    assert.equal(overdueList.body.count, 2);

    const searchList = await request(app).get('/api/tasks?q=wireframe').set('Authorization', auth);
    assert.equal(searchList.body.count, 1);
    assert.equal(searchList.body.data[0].title, 'Draft wireframe spec');

    const prioSorted = await request(app).get('/api/tasks?sort=priority&order=desc').set('Authorization', auth);
    assert.equal(prioSorted.body.data[0].priority, 'High');
    assert.equal(prioSorted.body.data[prioSorted.body.data.length - 1].priority, 'Low');
  });

  it('rejects malformed task IDs and empty update payloads with 400', async () => {
    const token = await createUserToken('Test User', 'bad@example.com');
    const badId = await request(app)
      .get('/api/tasks/not-a-valid-object-id')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(badId.status, 400);

    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Check empty PUT', dueDate: isoOffsetDays(1) });

    const emptyPut = await request(app)
      .put(`/api/tasks/${created.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    assert.equal(emptyPut.status, 400);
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
