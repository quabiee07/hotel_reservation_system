import { Router } from "express";
import oracledb from "oracledb";
import { getConnection } from "../db.js";

const router = Router();

function validRange(checkIn, checkOut) {
  const a = new Date(`${checkIn}T00:00:00`);
  const b = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return false;
  return b > a;
}

// GET /api/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD
// Availability is decided by pkg_hotel.get_available_rooms.
router.get("/", async (req, res, next) => {
  let conn;
  try {
    const { checkIn, checkOut } = req.query;

    if (!checkIn || !checkOut) {
      return res.status(400).json({ error: "checkIn and checkOut are required" });
    }
    if (!validRange(checkIn, checkOut)) {
      return res.status(400).json({ error: "Check-out must be later than check-in" });
    }

    conn = await getConnection();

    const result = await conn.execute(
      `BEGIN
         pkg_hotel.get_available_rooms(
           TO_DATE(:check_in, 'YYYY-MM-DD'),
           TO_DATE(:check_out, 'YYYY-MM-DD'),
           :rooms
         );
       END;`,
      {
        check_in: checkIn,
        check_out: checkOut,
        rooms: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR },
      },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    const cursor = result.outBinds.rooms;
    const available = await cursor.getRows();
    await cursor.close();

    let details = new Map();
    if (available.length > 0) {
      const binds = {};
      const placeholders = available.map((row, i) => {
        binds[`id${i}`] = row.ROOM_ID;
        return `:id${i}`;
      });

      const info = await conn.execute(
        `SELECT r.room_id, r.floor, r.status, rt.type_name, rt.max_occupancy
           FROM rooms r
           JOIN room_types rt ON rt.room_type_id = r.room_type_id
          WHERE r.room_id IN (${placeholders.join(", ")})`,
        binds,
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      details = new Map(info.rows.map((row) => [row.ROOM_ID, row]));
    }

    const rooms = available.map((row) => {
      const info = details.get(row.ROOM_ID) || {};
      return {
        roomId: row.ROOM_ID,
        roomNumber: row.ROOM_NUMBER,
        baseRate: row.BASE_RATE,
        floor: info.FLOOR ?? null,
        status: info.STATUS ?? null,
        typeName: info.TYPE_NAME ?? null,
        maxOccupancy: info.MAX_OCCUPANCY ?? null,
      };
    });

    res.json(rooms);
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

export default router;
