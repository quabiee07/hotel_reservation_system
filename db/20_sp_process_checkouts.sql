-- COMP214 — Advanced Database Concepts
-- Term Project: Hotel Reservation System
-- File: 20_sp_process_checkouts.sql

CREATE OR REPLACE PROCEDURE sp_process_checkouts(
    p_due_date IN DATE
) IS
    -- Explicit cursor: find reservations that are checked in and due by the supplied date
    CURSOR c_due IS
        SELECT reservation_id, room_id
        FROM reservations
        WHERE status = 'CHECKED_IN'
          AND check_out_date <= p_due_date;

    -- Named exception for the no-checkouts-found failure path
    e_no_checkouts EXCEPTION;

    v_reservation_id reservations.reservation_id%TYPE;
    v_room_id        reservations.room_id%TYPE;
    v_total          reservations.total_amount%TYPE;
    v_count          PLS_INTEGER := 0;
BEGIN
    -- Open the due-reservation cursor
    OPEN c_due;

    -- Process each due reservation
    LOOP
        -- Read the next reservation and room
        FETCH c_due INTO v_reservation_id, v_room_id;
        EXIT WHEN c_due%NOTFOUND;

        -- Calculate the total before updating the reservations table
        v_total := fn_reservation_total(v_reservation_id);

        -- Mark the reservation as checked out and store its total
        UPDATE reservations
        SET status = 'CHECKED_OUT',
            total_amount = v_total
        WHERE reservation_id = v_reservation_id;

        -- Make the reservation's room available again
        UPDATE rooms
        SET status = 'AVAILABLE'
        WHERE room_id = v_room_id;

        -- Track how many reservations were processed
        v_count := v_count + 1;
    END LOOP;

    -- Close the cursor
    CLOSE c_due;

    -- Raise the named exception when no reservations were processed
    IF v_count = 0 THEN
        RAISE e_no_checkouts;
    END IF;

    -- Report success
    DBMS_OUTPUT.PUT_LINE('Checkouts processed: ' || v_count);
EXCEPTION
    -- Convert the named exception into a clear application error
    WHEN e_no_checkouts THEN
        RAISE_APPLICATION_ERROR(
            -20010,
            'No checked-in reservations were due for checkout.'
        );
END sp_process_checkouts;
/