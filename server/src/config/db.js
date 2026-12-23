import mongoose from 'mongoose';

let cached = globalThis.__chalksNBoardMongoose;
if (!cached) {
  cached = { conn: null, promise: null };
  globalThis.__chalksNBoardMongoose = cached;
}

export async function connectDatabase(mongoUri) {
  mongoose.set('strictQuery', true);

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
        bufferCommands: false,
      })
      .then((m) => m.connection)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  cached.conn = null;
  cached.promise = null;
}
