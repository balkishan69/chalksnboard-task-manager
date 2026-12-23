import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';

/** Runs the API against a temporary local mongod instance when MONGODB_URI is not set. */
async function main() {
  const mongod = await MongoMemoryServer.create({
    instance: { dbName: 'chalksnboard' },
  });
  const uri = mongod.getUri();
  await connectDatabase(uri);
  console.log(`[db:memory] Started real local MongoDB at ${uri}`);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[api] ChalksNBoard server listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      await mongod.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[dev-local] Failed:', err);
  process.exit(1);
});
