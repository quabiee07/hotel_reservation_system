import oracledb from "oracledb";

let pool;
let initializing;

function dbDisabled() {
  return process.env.DB_DISABLED === "true";
}

export async function initPool() {
  if (dbDisabled()) {
    console.log("[db] DB_DISABLED=true, skipping Oracle pool initialization");
    return null;
  }
  if (pool) return pool;
  if (initializing) return initializing;

  initializing = oracledb
    .createPool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: process.env.DB_CONNECT,
      poolMin: Number(process.env.DB_POOL_MIN || 1),
      poolMax: Number(process.env.DB_POOL_MAX || 4),
      poolIncrement: Number(process.env.DB_POOL_INCREMENT || 1),
    })
    .then((p) => {
      pool = p;
      console.log("[db] Oracle pool created");
      return p;
    })
    .catch((err) => {
      console.error("[db] Oracle pool init failed:", err.message);
      throw err;
    })
    .finally(() => {
      initializing = null;
    });

  return initializing;
}

export async function closePool() {
  if (pool) {
    await pool.close(0);
    pool = null;
  }
}

export async function getConnection() {
  if (dbDisabled()) {
    const err = new Error("Database access is disabled. Set DB_DISABLED=false in api/.env.");
    err.status = 503;
    err.code = "DB_DISABLED";
    throw err;
  }

  if (!pool) {
    try {
      await initPool();
    } catch (cause) {
      const err = new Error(
        "Database is unavailable. Check that Oracle is running and that DB_USER, DB_PASSWORD and DB_CONNECT are correct."
      );
      err.status = 503;
      err.code = "DB_UNAVAILABLE";
      err.cause = cause;
      throw err;
    }
  }

  return pool.getConnection();
}

export async function execute(sql, binds = {}, options = {}) {
  let conn;
  try {
    conn = await getConnection();
    return await conn.execute(sql, binds, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      ...options,
    });
  } finally {
    if (conn) await conn.close();
  }
}
