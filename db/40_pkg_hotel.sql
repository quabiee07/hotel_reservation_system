-- COMP214 — Advanced Database Concepts
-- Term Project: Hotel Reservation System
-- File: 40_pkg_hotel.sql

SET SERVEROUTPUT ON;
SELECT USER AS connected_as, SYSDATE AS run_on FROM dual;

-- SPEC

CREATE OR REPLACE PACKAGE pkg_hotel AS

  c_tax_rate CONSTANT NUMBER := 0.13;

  PROCEDURE book_reservation
    (p_guest_id IN guests.guest_id%TYPE,
    p_room_id IN rooms.room_id%TYPE,
    p_in IN reservations.check_in_date%TYPE,
    p_out IN reservations.check_out_date%TYPE,
    p_reservation_id OUT reservations.reservation_id%TYPE);

  PROCEDURE cancel_reservation
    (p_reservation_id IN reservations.reservation_id%TYPE);

  PROCEDURE process_checkouts
    (p_as_of IN DATE DEFAULT TRUNC(SYSDATE));

  FUNCTION fn_room_available
    (p_room_id IN rooms.room_id%TYPE,
    p_in IN reservations.check_in_date%TYPE,
    p_out IN reservations.check_out_date%TYPE,
    p_exclude_id IN reservations.reservation_id%TYPE DEFAULT NULL)
    RETURN CHAR;

  FUNCTION fn_reservation_total
    (p_reservation_id IN reservations.reservation_id%TYPE)
    RETURN NUMBER;

  PROCEDURE get_available_rooms
    (p_in IN reservations.check_in_date%TYPE,
    p_out IN reservations.check_out_date%TYPE,
    p_rooms OUT SYS_REFCURSOR);

  FUNCTION fn_get_call_count RETURN PLS_INTEGER;

END pkg_hotel;
/


-- BODY

CREATE OR REPLACE PACKAGE BODY pkg_hotel AS

  v_call_count PLS_INTEGER := 0;

  PROCEDURE log_pkg_error
  (p_where IN VARCHAR2,
  p_message IN VARCHAR2)
IS
BEGIN
  DBMS_OUTPUT.PUT_LINE('[pkg_hotel] ERROR in ' || p_where || ': ' || p_message);
END log_pkg_error;

PROCEDURE bump_call_count
IS
BEGIN
  v_call_count := v_call_count + 1;
END bump_call_count;

-- fn_room_available

FUNCTION fn_room_available
  (p_room_id IN rooms.room_id%TYPE,
  p_in IN reservations.check_in_date%TYPE,
  p_out IN reservations.check_out_date%TYPE,
  p_exclude_id IN reservations.reservation_id%TYPE DEFAULT NULL)
  RETURN CHAR
IS 
  v_room_exists NUMBER := 0;
  v_cnt NUMBER := 0;
BEGIN
  bump_call_count;

  IF p_in IS NULL OR p_out IS NULL OR p_out <= p_in THEN
    RAISE_APPLICATION_ERROR(-20002, 'Invalid date range.');
  END IF;

  SELECT COUNT(*) INTO v_room_exists
  FROM rooms
  WHERE room_id = p_room_id;

  IF v_room_exists = 0 THEN
    RAISE_APPLICATION_ERROR(-20001, 'Room ' || p_room_id || ' does not exist.');
  END IF;

  SELECT COUNT(*) 
  INTO v_cnt
  FROM reservations
  WHERE room_id = p_room_id
    AND status IN ('BOOKED', 'CHECKED_IN')
    AND p_in < check_out_date
    AND p_out > check_in_date
    AND (p_exclude_id IS NULL OR reservation_id <> p_exclude_id);

  IF v_cnt > 0 THEN
    RETURN 'N';
  ELSE
    RETURN 'Y';
  END IF;

EXCEPTION
  WHEN OTHERS THEN
    log_pkg_error('fn_room_available', SQLERRM);
    RAISE;
END fn_room_available;


-- fn_reservation_total

FUNCTION fn_reservation_total
  (p_reservation_id IN reservations.reservation_id%TYPE)
  RETURN NUMBER
IS 
  v_room_cost NUMBER := 0;
  v_services NUMBER := 0;
BEGIN
  bump_call_count;

  SELECT (TRUNC(r.check_out_date) - TRUNC(r.check_in_date)) * rt.base_rate
  INTO v_room_cost
  FROM reservations r
    JOIN rooms rm ON rm.room_id = r.room_id
    JOIN room_types rt ON rt.room_type_id = rm.room_type_id
  WHERE r.reservation_id = p_reservation_id;

  SELECT NVL(SUM(s.price * rs.quantity), 0)
  INTO v_services
  FROM reservation_services rs
    JOIN services s ON s.service_id = rs.service_id
  WHERE rs.reservation_id = p_reservation_id;

  RETURN v_room_cost + v_services;

EXCEPTION
  WHEN NO_DATA_FOUND THEN
    log_pkg_error('fn_reservation_total', 'Reservation ' || p_reservation_id || ' was not found.');
    RAISE_APPLICATION_ERROR(-20003, 'Reservation ' || p_reservation_id || ' was not found.');
  WHEN OTHERS THEN
    log_pkg_error('fn_reservation_total', SQLERRM);
    RAISE;
END fn_reservation_total;


-- book_reservation

PROCEDURE book_reservation
  (p_guest_id IN guests.guest_id%TYPE,
  p_room_id IN rooms.room_id%TYPE,
  p_in IN reservations.check_in_date%TYPE,
  p_out IN reservations.check_out_date%TYPE,
  p_reservation_id OUT reservations.reservation_id%TYPE)
IS
  e_parent_missing EXCEPTION;
  PRAGMA EXCEPTION_INIT(e_parent_missing, -2291);
BEGIN
  bump_call_count;

  IF fn_room_available(p_room_id, p_in, p_out) = 'N' then
    RAISE_APPLICATION_ERROR(-20004, 'Room ' || p_room_id || ' is not available for those dates.');
  END IF;

  INSERT INTO reservations
    (reservation_id, guest_id, room_id, check_in_date, check_out_date, status)
  values
    (seq_reservation.NEXTVAL, p_guest_id, p_room_id, p_in, p_out, 'BOOKED')
  RETURNING reservation_id INTO p_reservation_id;

exception
  WHEN e_parent_missing then
    log_pkg_error('book_reservation', SQLERRM);
    RAISE_APPLICATION_ERROR(-20005, 'Guest or room does not exist.');
  WHEN OTHERS then
    log_pkg_error('book_reservation', SQLERRM);
    RAISE;
END book_reservation;


-- cancel_reservation

PROCEDURE cancel_reservation
  (p_reservation_id IN reservations.reservation_id%TYPE)
IS
BEGIN
  bump_call_count;

  UPDATE reservations
  SET status = 'CANCELLED'
  WHERE reservation_id = p_reservation_id AND status = 'BOOKED';

  IF SQL%ROWCOUNT = 0 THEN
    RAISE_APPLICATION_ERROR(-20006, 'Reservation ' || p_reservation_id || ' was not found or is not cancellable.');
  END IF;

EXCEPTION
  WHEN OTHERS THEN
    log_pkg_error('cancel_reservation', SQLERRM);
    RAISE;
END cancel_reservation;


-- process_checkouts

PROCEDURE process_checkouts
  (p_as_of IN DATE DEFAULT TRUNC(SYSDATE))
IS
BEGIN
  bump_call_count;

  UPDATE reservations
  SET status = 'CHECKED_OUT'
  WHERE status = 'CHECKED_IN' AND TRUNC(check_out_date) <= TRUNC(p_as_of);

  DBMS_OUTPUT.PUT_LINE(SQL%ROWCOUNT || ' reservation(s) checked out.');

EXCEPTION
  WHEN OTHERS THEN
    log_pkg_error('process_checkouts', SQLERRM);
    RAISE;
END process_checkouts;


-- get_available_rooms

PROCEDURE get_available_rooms
  (p_in IN reservations.check_in_date%TYPE,
  p_out IN reservations.check_out_date%TYPE,
  p_rooms OUT SYS_REFCURSOR)
IS
BEGIN
  bump_call_count;

  IF p_in IS NULL OR p_out IS NULL OR p_out <= p_in THEN
    RAISE_APPLICATION_ERROR(-20002, 'Invalid date range.');
  END IF;

  OPEN p_rooms FOR
    SELECT rm.room_id, rm.room_number, rt.base_rate
    FROM   rooms rm
      JOIN room_types rt ON rt.room_type_id = rm.room_type_id
    WHERE  NOT EXISTS (
      SELECT 1
      FROM   reservations r
      WHERE  r.room_id = rm.room_id
      AND  r.status IN ('BOOKED', 'CHECKED_IN')
      AND  p_in  < r.check_out_date
      AND  p_out > r.check_in_date)
    ORDER BY rm.room_number;

EXCEPTION
  WHEN OTHERS THEN
    log_pkg_error('get_available_rooms', SQLERRM);
    RAISE;
END get_available_rooms;


-- fn_get_call_count

FUNCTION fn_get_call_count RETURN PLS_INTEGER
IS
BEGIN
  RETURN v_call_count;
END fn_get_call_count;

END pkg_hotel;
/
