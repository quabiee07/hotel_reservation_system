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
