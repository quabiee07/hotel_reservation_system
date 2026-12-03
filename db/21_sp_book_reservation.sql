-- COMP214 — Advanced Database Concepts
-- Term Project: Hotel Reservation System
-- File: 21_sp_book_reservation.sql

CREATE OR REPLACE PROCEDURE sp_book_reservation(
    p_guest_id IN NUMBER,
    p_room_id IN NUMBER,
    p_check_in IN DATE,
    p_check_out IN DATE,
    p_adults IN NUMBER,
    p_children IN NUMBER,
    p_code IN VARCHAR2,
    p_reservation_id OUT NUMBER
) IS
    e_guest_missing EXCEPTION;
    e_invalid_dates EXCEPTION;
    e_check_in_past EXCEPTION;
    e_room_missing EXCEPTION;
    e_room_maintenance EXCEPTION;
    e_invalid_party EXCEPTION;
    e_over_capacity EXCEPTION;
    e_room_unavailable EXCEPTION;

    v_status rooms.status%TYPE;
    v_max_room_types room_types.max_occupancy%TYPE;
BEGIN
    -- Guest must exist
    BEGIN
        SELECT guest_id INTO v_status
        FROM guests
        WHERE guest_id = p_guest_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE e_guest_missing;
    END;

    -- Dates must be valid
    IF p_check_in IS NULL OR p_check_out IS NULL
       OR p_check_out <= p_check_in THEN
        RAISE e_invalid_dates;
    END IF;

    IF TRUNC(p_check_in) < TRUNC(SYSDATE) THEN
        RAISE e_check_in_past;
    END IF;

    -- Party must be valid
    IF p_adults IS NULL OR p_adults < 1
       OR p_children IS NULL OR p_children < 0 THEN
        RAISE e_invalid_party;
    END IF;

    -- Room must exist
    BEGIN
        SELECT r.status, rt.max_occupancy
        INTO v_status, v_max_room_types
        FROM rooms r
        JOIN room_types rt ON rt.room_type_id = r.room_type_id
        WHERE r.room_id = p_room_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE e_room_missing;
    END;

    IF v_status = 'MAINTENANCE' THEN
        RAISE e_room_maintenance;
    END IF;

    IF p_adults + p_children > v_max_room_types THEN
        RAISE e_over_capacity;
    END IF;

    IF fn_room_available(
           p_room_id, p_check_in, p_check_out, NULL
       ) <> 'Y' THEN
        RAISE e_room_unavailable;
    END IF;

    -- Insert reservation
    p_reservation_id := seq_reservation.NEXTVAL;

    INSERT INTO reservations(
        reservation_id, confirmation_code, guest_id, room_id,
        check_in_date, check_out_date, adults, children, status
    ) VALUES(
        p_reservation_id, p_code, p_guest_id, p_room_id,
        p_check_in, p_check_out, p_adults, p_children, 'BOOKED'
    );
EXCEPTION
    WHEN e_guest_missing THEN
        RAISE_APPLICATION_ERROR(-20002, 'Guest does not exist.');

    WHEN e_invalid_dates THEN
        RAISE_APPLICATION_ERROR(
            -20003,
            'Check-out date must be later than check-in date.'
        );

    WHEN e_check_in_past THEN
        RAISE_APPLICATION_ERROR(
            -20004,
            'Check-in date cannot be in the past.'
        );

    WHEN e_room_missing THEN
        RAISE_APPLICATION_ERROR(-20005, 'Room does not exist.');

    WHEN e_room_maintenance THEN
        RAISE_APPLICATION_ERROR(
            -20006,
            'Room is under maintenance.'
        );

    WHEN e_invalid_party THEN
        RAISE_APPLICATION_ERROR(
            -20009,
            'Adults must be at least 1 and children cannot be negative.'
        );

    WHEN e_over_capacity THEN
        RAISE_APPLICATION_ERROR(-20007, 'Party exceeds room occupancy.');

    WHEN e_room_unavailable THEN
        RAISE_APPLICATION_ERROR(
            -20008,
            'Room is unavailable for those dates.'
        );
END sp_book_reservation;
/
