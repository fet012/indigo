// lib/db.ts
// One Mongoose connection per Node process, cached on `global` so hot reloads (dev) and
// warm serverless invocations reuse it instead of opening a new pool per request.
// On cPanel (one long-running Node process) this means exactly one pool for the whole app.
import mongoose from "mongoose";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalForMongoose = global as unknown as { mongoose?: Cache };
const cached: Cache = (globalForMongoose.mongoose ??= { conn: null, promise: null });

async function dbConnect() {
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;

  if (!cached.promise) {
    // Checked here rather than at import time so `next build` doesn't need the variable.
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set");

    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10, // per process; Atlas free/shared tiers allow ~500 connections in total
      // Kept open so parallel queries don't each wait for a new TLS connection to Atlas.
      minPoolSize: 4,
      serverSelectionTimeoutMS: 10_000, // fail a request in 10s instead of hanging for 30s
      socketTimeoutMS: 45_000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null; // let the next request retry instead of caching the failure
    throw e;
  }

  return cached.conn;
}

export default dbConnect;
