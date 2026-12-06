import mongoose from 'mongoose';
import { httpError } from './lib/errors.js';

// Reuse one connection across warm serverless invocations.
const cached = globalThis.__omniMongo || (globalThis.__omniMongo = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn) return cached.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw httpError(500, 'Server misconfigured: MONGODB_URI is not set.');
  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB || 'omniapi',
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 5,
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw httpError(503, `Database connection failed: ${err.message}`);
  }
  return cached.conn;
}
