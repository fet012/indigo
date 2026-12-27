// instrumentation.ts — runs once when the server process starts (experimental.instrumentationHook).
// Opens the MongoDB connection straight away and creates any missing indexes, so the first guest or staff request after a restart
// doesn't wait for it (about 3s from the cPanel host).
export async function register() {
  // Keep the import inside this exact check: it's how Next leaves it out of the edge build.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (!process.env.MONGODB_URI) return;
    const { default: dbConnect } = await import("@/lib/db");
    const { createIndexes } = await import("@/lib/indexes");
    // Not awaited: pages that don't need the database are served meanwhile. Requests retry on failure.
    dbConnect()
      .then(createIndexes)
      .catch((err) => console.error("[startup] MongoDB connection failed:", err));
  }
}
