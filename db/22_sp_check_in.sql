CREATE OR REPLACE PROCEDURE sp_check_in_reservation(
    p_reservation_id IN reservations.reservation_id%TYPE
) IS
    e_not_booked EXCEPTION;
    e_too_early EXCEPTION;
    e_room_maintenance EXCEPTION;
    e_room_occupied EXCEPTION;

    v_status reservations.status%TYPE;
    v_check_in reservations.check_in_date%TYPE;
    v_room_id reservations.room_id%TYPE;
    v_room_status rooms.status%TYPE;
BEGIN
    SELECT r.status, r.check_in_date, r.room_id, rm.status
    INTO v_status, v_check_in, v_room_id, v_room_status
    FROM reservations r
    JOIN rooms rm ON rm.room_id = r.room_id
    WHERE r.reservation_id = p_reservation_id
    FOR UPDATE OF r.status;

    IF v_status <> 'BOOKED' THEN
        RAISE e_not_booked;
    END IF;

    IF TRUNC(v_check_in) > TRUNC(SYSDATE) THEN
        RAISE e_too_early;
    END IF;

    IF v_room_status = 'MAINTENANCE' THEN
        RAISE e_room_maintenance;
    END IF;

    IF v_room_status = 'OCCUPIED' THEN
        RAISE e_room_occupied;
    END IF;

    UPDATE reservations
    SET status = 'CHECKED_IN'
    WHERE reservation_id = p_reservation_id;

    UPDATE rooms
    SET status = 'OCCUPIED'
    WHERE room_id = v_room_id;

    DBMS_OUTPUT.PUT_LINE('Reservation ' || p_reservation_id || ' checked in.');
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20011, 'Reservation not found.');

    WHEN e_not_booked THEN
        RAISE_APPLICATION_ERROR(
            -20012,
            'Reservation is not in BOOKED status.'
        );

    WHEN e_too_early THEN
        RAISE_APPLICATION_ERROR(
            -20013,
            'Cannot check in before the arrival date.'
        );

    WHEN e_room_maintenance THEN
        RAISE_APPLICATION_ERROR(-20014, 'Room is under maintenance.');

    WHEN e_room_occupied THEN
        RAISE_APPLICATION_ERROR(-20015, 'Room is already occupied.');
END sp_check_in_reservation;
/
