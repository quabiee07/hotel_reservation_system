import { Router } from "express";
import oracledb from "oracledb";
import { getConnection } from "../db.js";

const router = Router();

function mapRoom(row) {
  return {
    roomId: row.ROOM_ID,
    roomNumber: row.ROOM_NUMBER,
    floor: row.FLOOR,
    status: row.STATUS,
    roomTypeId: row.ROOM_TYPE_ID,
    typeName: row.TYPE_NAME,
    baseRate: row.BASE_RATE,
    maxOccupancy: row.MAX_OCCUPANCY,
  };
}

// GET /api/rooms?q=
router.get("/", async (req, res, next) => {
  let conn;
  try {
    const q = String(req.query.q || "").trim().toLowerCase();
    const like = q ? `%${q}%` : null;

    conn = await getConnection();
    const result = await conn.execute(
      `SELECT r.room_id, r.room_number, r.floor, r.status,
              rt.room_type_id, rt.type_name, rt.base_rate, rt.max_occupancy
         FROM rooms r
         JOIN room_types rt ON rt.room_type_id = r.room_type_id
        WHERE (:q IS NULL
               OR LOWER(r.room_number) LIKE :q
               OR LOWER(rt.type_name) LIKE :q
               OR TO_CHAR(r.floor) LIKE :q)
        ORDER BY r.room_number`,
      { q: like },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows.map(mapRoom));
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

export default router;
