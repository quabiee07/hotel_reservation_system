import { Router } from "express";
import oracledb from "oracledb";
import { getConnection } from "../db.js";

const router = Router();

function today() {
  return new Date().toISOString().slice(0, 10);
}

function isValidDate(value) {
  return typeof value === "string" && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

function mapDue(row) {
  return {
    reservationId: row.RESERVATION_ID,
    confirmationCode: row.CONFIRMATION_CODE,
    guestName: row.GUEST_NAME,
    roomNumber: row.ROOM_NUMBER,
    checkInDate: row.CHECK_IN_DATE,
    checkOutDate: row.CHECK_OUT_DATE,
    status: row.STATUS,
  };
}

// GET /api/checkout/due?asOf=YYYY-MM-DD
router.get("/due", async (req, res, next) => {
  let conn;
  const asOf = typeof req.query.asOf === "string" && req.query.asOf ? req.query.asOf : today();

  try {
    if (!isValidDate(asOf)) {
      return res.status(400).json({ error: "asOf must be a valid date (YYYY-MM-DD)" });
    }

    conn = await getConnection();
    const result = await conn.execute(
      `SELECT r.reservation_id, r.confirmation_code,
              g.first_name || ' ' || g.last_name AS guest_name,
              rm.room_number, r.check_in_date, r.check_out_date, r.status
         FROM reservations r
         JOIN guests g ON g.guest_id = r.guest_id
         LEFT JOIN rooms rm ON rm.room_id = r.room_id
        WHERE r.status = 'CHECKED_IN'
          AND r.check_out_date <= TO_DATE(:as_of, 'YYYY-MM-DD')
        ORDER BY r.check_out_date, r.reservation_id`,
      { as_of: asOf },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({ asOf, count: result.rows.length, reservations: result.rows.map(mapDue) });
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

// POST /api/checkout { asOf?: "YYYY-MM-DD" }
// Processes every CHECKED_IN reservation due by asOf via sp_process_checkouts.
router.post("/", async (req, res, next) => {
  let conn;
  const asOf = req.body?.asOf || today();

  try {
    if (!isValidDate(asOf)) {
      return res.status(400).json({ error: "asOf must be a valid date (YYYY-MM-DD)" });
    }

    conn = await getConnection();

    const dueResult = await conn.execute(
      `SELECT COUNT(*) AS due_count
         FROM reservations
        WHERE status = 'CHECKED_IN'
          AND check_out_date <= TO_DATE(:as_of, 'YYYY-MM-DD')`,
      { as_of: asOf },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    const due = dueResult.rows[0].DUE_COUNT;
    if (due === 0) {
      return res.json({
        asOf,
        processed: 0,
        message: "No checked-in reservations were due for checkout.",
      });
    }

    await conn.execute(
      `BEGIN sp_process_checkouts(TO_DATE(:as_of, 'YYYY-MM-DD')); END;`,
      { as_of: asOf }
    );
    await conn.commit();

    res.json({ asOf, processed: due });
  } catch (err) {
    if (conn) await conn.rollback();
    if (err.errorNum === 20010) {
      return res.json({
        asOf,
        processed: 0,
        message: "No checked-in reservations were due for checkout.",
      });
    }
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

export default router;
