
CREATE OR REPLACE TRIGGER trg_room_overlap
FOR INSERT OR UPDATE OF room_id, check_in_date, check_out_date, status
ON reservations
COMPOUND TRIGGER
    -- Store reservation IDs that need overlap checking
    TYPE t_ids IS TABLE OF reservations.reservation_id%TYPE
        INDEX BY PLS_INTEGER;
    g_ids t_ids;

    AFTER EACH ROW IS
    BEGIN
        -- Check only reservations that occupy a room
        IF :NEW.status IN ('BOOKED', 'CHECKED_IN') THEN
            g_ids(g_ids.COUNT + 1) := :NEW.reservation_id;
        END IF;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        r reservations%ROWTYPE;
    BEGIN
        -- Recheck each changed reservation after the statement completes
        FOR i IN 1 .. g_ids.COUNT LOOP
            SELECT *
            INTO r
            FROM reservations
            WHERE reservation_id = g_ids(i);

            -- Ignore this reservation itself when checking room availability
            IF fn_room_available(
                   r.room_id,
                   r.check_in_date,
                   r.check_out_date,
                   r.reservation_id
               ) = 'N'
            THEN
                RAISE_APPLICATION_ERROR(
                    -20001,
                    'That room is already booked for those dates.'
                );
            END IF;
        END LOOP;
    END AFTER STATEMENT;
END trg_room_overlap;
/