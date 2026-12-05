import "dotenv/config";
import express from "express";
import cors from "cors";
import { initPool, closePool, getConnection } from "./db.js";
import availabilityRouter from "./routes/availability.js";
import bookingsRouter from "./routes/bookings.js";
import guestsRouter from "./routes/guests.js";
import checkoutRouter from "./routes/checkout.js";
import auditRouter from "./routes/audit.js";
import roomsRouter from "./routes/rooms.js";

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(cors({ origin: true }));
app.use(express.json());

app.get("/api/health", async (_req, res) => {
  if (process.env.DB_DISABLED === "true") {
    return res.json({ ok: true, db: "disabled" });
  }

  let conn;
  try {
    conn = await getConnection();
    await conn.execute("SELECT 1 FROM dual");
    res.json({ ok: true, db: "connected" });
  } catch (err) {
    res.json({ ok: true, db: "unavailable", reason: err.message });
  } finally {
    if (conn) await conn.close();
  }
});

app.use("/api/availability", availabilityRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/guests", guestsRouter);
app.use("/api/checkout", checkoutRouter);
app.use("/api/audit", auditRouter);
app.use("/api/rooms", roomsRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Not found", path: req.path });
});

app.use((err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message || "Internal server error";
  let code = err.code;

  if (err.errorNum) {
    code = `ORA-${err.errorNum}`;
    message = message.replace(/^ORA-\d+:\s*/, "");
    if (err.errorNum >= 20000 && err.errorNum <= 20999) status = 400;
    else if ([1, 1400, 2290, 2291, 2292, 12899].includes(err.errorNum)) status = 400;
  }

  if (code === "DB_DISABLED" || code === "DB_UNAVAILABLE") status = 503;

  if (typeof code === "string" && (code.startsWith("NJS-") || code === "ECONNREFUSED")) {
    status = 503;
    code = "DB_UNAVAILABLE";
    message =
      "Database is unavailable. Check that Oracle is running and that DB_USER, DB_PASSWORD and DB_CONNECT are correct.";
  }

  const payload = { error: message };
  if (code) payload.code = code;
  if (process.env.NODE_ENV !== "production" && err.stack && status >= 500 && status !== 503) {
    payload.stack = err.stack;
  }

  console.error("[error]", code || "", message);
  res.status(status).json(payload);
});

const server = app.listen(port, async () => {
  if (process.env.DB_DISABLED !== "true") {
    try {
      await initPool();
    } catch {
      // pool is created lazily on the first request once the DB is reachable
    }
  }
  console.log(`[api] listening on http://localhost:${port}`);
});

async function shutdown() {
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
