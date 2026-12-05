import crypto from "node:crypto";
import { Router } from "express";
import oracledb from "oracledb";
import { getConnection } from "../db.js";

const router = Router();

function isValidDate(value) {
  return typeof value === "string" && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

function validRange(checkIn, checkOut) {
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) return false;
  return new Date(`${checkOut}T00:00:00`) > new Date(`${checkIn}T00:00:00`);
}

function confirmationCode() {
  return `HTL-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// POST /api/bookings
// Booking, capacity, past-date and overlap rules are enforced by sp_book_reservation.
router.post("/", async (req, res, next) => {
  let conn;
  try {
    const { guestId, roomId, checkIn, checkOut, adults = 1, children = 0 } = req.body;

    if (!guestId || !roomId || !checkIn || !checkOut) {
      return res.status(400).json({ error: "guestId, roomId, checkIn and checkOut are required" });
    }
    if (!validRange(checkIn, checkOut)) {
      return res.status(400).json({ error: "Check-out must be later than check-in" });
    }

    const code = confirmationCode();
    conn = await getConnection();

    const result = await conn.execute(
      `BEGIN
         sp_book_reservation(
           :guest_id,
           :room_id,
           TO_DATE(:check_in, 'YYYY-MM-DD'),
           TO_DATE(:check_out, 'YYYY-MM-DD'),
           :adults,
           :children,
           :code,
           :reservation_id
         );
       END;`,
      {
        guest_id: Number(guestId),
        room_id: Number(roomId),
        check_in: checkIn,
        check_out: checkOut,
        adults: Number(adults),
        children: Number(children),
        code,
        reservation_id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      }
    );

    await conn.commit();

    res.status(201).json({
      reservationId: result.outBinds.reservation_id,
      confirmationCode: code,
    });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

// GET /api/bookings/arrivals?asOf=YYYY-MM-DD
// Lists BOOKED reservations due on or before asOf.
router.get("/arrivals", async (req, res, next) => {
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
              rm.room_number, rm.status AS room_status,
              r.check_in_date, r.check_out_date, r.status
         FROM reservations r
         JOIN guests g ON g.guest_id = r.guest_id
         JOIN rooms rm ON rm.room_id = r.room_id
        WHERE r.status = 'BOOKED'
          AND TRUNC(r.check_in_date) <= TO_DATE(:as_of, 'YYYY-MM-DD')
        ORDER BY r.check_in_date, r.reservation_id`,
      { as_of: asOf },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json({
      asOf,
      count: result.rows.length,
      arrivals: result.rows.map((row) => ({
        reservationId: row.RESERVATION_ID,
        confirmationCode: row.CONFIRMATION_CODE,
        guestName: row.GUEST_NAME,
        roomNumber: row.ROOM_NUMBER,
        roomStatus: row.ROOM_STATUS,
        checkInDate: row.CHECK_IN_DATE,
        checkOutDate: row.CHECK_OUT_DATE,
        status: row.STATUS,
      })),
    });
  } catch (err) {
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

// POST /api/bookings/:id/check-in
// Check-in rules are enforced by sp_check_in_reservation.
router.post("/:id/check-in", async (req, res, next) => {
  let conn;
  try {
    const reservationId = Number(req.params.id);
    if (!Number.isInteger(reservationId) || reservationId <= 0) {
      return res.status(400).json({ error: "Invalid reservation id" });
    }

    conn = await getConnection();
    await conn.execute(
      `BEGIN sp_check_in_reservation(:reservation_id); END;`,
      { reservation_id: reservationId }
    );
    await conn.commit();

    res.json({ ok: true, reservationId, status: "CHECKED_IN" });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

// DELETE /api/bookings/:id
// Cancellation rules are enforced by pkg_hotel.cancel_reservation.
router.delete("/:id", async (req, res, next) => {
  let conn;
  try {
    const reservationId = Number(req.params.id);
    if (!Number.isInteger(reservationId) || reservationId <= 0) {
      return res.status(400).json({ error: "Invalid reservation id" });
    }

    conn = await getConnection();
    await conn.execute(
      `BEGIN pkg_hotel.cancel_reservation(:reservation_id); END;`,
      { reservation_id: reservationId }
    );
    await conn.commit();

    res.json({ ok: true, reservationId });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) await conn.close();
  }
});

export default router;
