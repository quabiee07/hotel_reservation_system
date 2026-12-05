import { Router } from "express";
import oracledb from "oracledb";
import { getConnection } from "../db.js";

const router = Router();

function mapGuest(row) {
  return {
    guestId: row.GUEST_ID,
    firstName: row.FIRST_NAME,
    lastName: row.LAST_NAME,
    email: row.EMAIL,
    phone: row.PHONE,
    loyaltyTier: row.LOYALTY_TIER,
    createdAt: row.CREATED_AT,
  };
}

function mapReservation(row) {
  return {
    reservationId: row.RESERVATION_ID,
    confirmationCode: row.CONFIRMATION_CODE,
    roomId: row.ROOM_ID,
    roomNumber: row.ROOM_NUMBER,
    checkInDate: row.CHECK_IN_DATE,
    checkOutDate: row.CHECK_OUT_DATE,
    adults: row.ADULTS,
    children: row.CHILDREN,
    status: row.STATUS,
    totalAmount: row.TOTAL_AMOUNT,
    total: row.CALC_TOTAL,
  };
}

// GET /api/guests?q=
router.get("/", async (req, res, next) => {
  let conn;
  try {
    const q = String(req.query.q || "").trim().toLowerCase();
    const like = q ? `%${q}%` : null;

    conn = await getConnection();
    const result = await conn.execute(
      `SELECT guest_id, first_name, last_name, email, phone, loyalty_tier, created_at
         FROM guests
        WHERE (:q IS NULL
               OR LOWER(first_name || ' ' || last_name) LIKE :q
               OR LOWER(email) LIKE :q
               OR phone LIKE :q)
        ORDER BY last_name, first_name
        FETCH FIRST 100 ROWS ONLY`,
      { q: like },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows.map(mapGuest));
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

// GET /api/guests/:id
// Reservation totals come from fn_reservation_total.
router.get("/:id", async (req, res, next) => {
  let conn;
  try {
    const guestId = Number(req.params.id);
    if (!Number.isInteger(guestId) || guestId <= 0) {
      return res.status(400).json({ error: "Invalid guest id" });
    }

    conn = await getConnection();

    const guestResult = await conn.execute(
      `SELECT guest_id, first_name, last_name, email, phone, loyalty_tier, created_at
         FROM guests
        WHERE guest_id = :guest_id`,
      { guest_id: guestId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (guestResult.rows.length === 0) {
      return res.status(404).json({ error: "Guest not found" });
    }

    const resResult = await conn.execute(
      `SELECT r.reservation_id, r.confirmation_code, r.room_id, rm.room_number,
              r.check_in_date, r.check_out_date, r.adults, r.children,
              r.status, r.total_amount,
              fn_reservation_total(r.reservation_id) AS calc_total
         FROM reservations r
         LEFT JOIN rooms rm ON rm.room_id = r.room_id
        WHERE r.guest_id = :guest_id
        ORDER BY r.check_in_date DESC`,
      { guest_id: guestId },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({
      ...mapGuest(guestResult.rows[0]),
      reservations: resResult.rows.map(mapReservation),
    });
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

export default router;
