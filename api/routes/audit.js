import { Router } from "express";
import oracledb from "oracledb";
import { getConnection } from "../db.js";

const router = Router();

function mapEntry(row) {
  return {
    logId: row.LOG_ID,
    tableName: row.TABLE_NAME,
    action: row.ACTION,
    recordId: row.RECORD_ID,
    oldValue: row.OLD_VALUE,
    newValue: row.NEW_VALUE,
    changedBy: row.CHANGED_BY,
    changedAt: row.CHANGED_AT,
  };
}

// GET /api/audit?table=RESERVATIONS&action=UPDATE&limit=100
router.get("/", async (req, res, next) => {
  let conn;
  try {
    const table = req.query.table ? String(req.query.table).toUpperCase() : null;
    const action = req.query.action ? String(req.query.action).toUpperCase() : null;
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);

    conn = await getConnection();
    const result = await conn.execute(
      `SELECT *
         FROM (
           SELECT log_id, table_name, action, record_id, old_value, new_value,
                  changed_by, changed_at
             FROM audit_log
            WHERE (:table_name IS NULL OR table_name = :table_name)
              AND (:action IS NULL OR action = :action)
            ORDER BY changed_at DESC, log_id DESC
         )
        WHERE ROWNUM <= :row_limit`,
      { table_name: table, action, row_limit: limit },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows.map(mapEntry));
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

export default router;
