-- COMP214 — Advanced Database Concepts
-- Term Project: Hotel Reservation System
-- File: 05_violations.sql


SET SERVEROUTPUT ON;
SELECT USER AS connected_as, SYSDATE AS run_on FROM dual;


DECLARE
    v_id NUMBER := seq_reservation.NEXTVAL;
BEGIN
    INSERT INTO reservations (
        reservation_id, confirmation_code, guest_id, room_id,
        check_in_date, check_out_date, adults, children, status
    ) VALUES (
        v_id, 'TEST-OVERLAP-TRG', 2, 1,
        TRUNC(SYSDATE) - 1, TRUNC(SYSDATE) + 1, 2, 0, 'BOOKED'
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 01 overlap trigger accepted a conflicting booking.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 01 overlap trigger: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    sp_book_reservation(
        1, 3, TRUNC(SYSDATE) + 5, TRUNC(SYSDATE) + 8,
        2, 0, 'TEST-OVERLAP-PROC', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 02 procedure accepted an overlapping booking.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 02 procedure overlap: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    sp_book_reservation(
        1, 2, TRUNC(SYSDATE) - 1, TRUNC(SYSDATE) + 1,
        1, 0, 'TEST-PAST-DATE', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 03 past check-in was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 03 past check-in: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    sp_book_reservation(
        1, 2, TRUNC(SYSDATE) + 2, TRUNC(SYSDATE) + 2,
        1, 0, 'TEST-BAD-DATES', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 04 equal check-in/check-out dates were accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 04 invalid date range: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    sp_book_reservation(
        9999, 2, TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 22,
        1, 0, 'TEST-MISSING-GUEST', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 05 missing guest was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 05 missing guest: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    sp_book_reservation(
        1, 9999, TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 22,
        1, 0, 'TEST-MISSING-ROOM', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 06 missing room was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 06 missing room: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    UPDATE rooms SET status = 'MAINTENANCE' WHERE room_id = 4;
    sp_book_reservation(
        1, 4, TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 22,
        1, 0, 'TEST-MAINTENANCE', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 07 maintenance room was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 07 maintenance room: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    sp_book_reservation(
        1, 2, TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 22,
        3, 0, 'TEST-OVER-CAPACITY', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 08 over-capacity party was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 08 over capacity: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER;
BEGIN
    sp_book_reservation(
        1, 2, TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 22,
        0, 0, 'TEST-INVALID-PARTY', v_id
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 09 invalid party was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 09 invalid party: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER := seq_reservation.NEXTVAL;
BEGIN
    INSERT INTO reservations (
        reservation_id, confirmation_code, guest_id, room_id,
        check_in_date, check_out_date, adults, children, status
    ) VALUES (
        v_id, 'TEST-CK-DATES', 1, 2,
        TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 20, 1, 0, 'BOOKED'
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 10 date check constraint accepted equal dates.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 10 date check constraint: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER := seq_guest.NEXTVAL;
BEGIN
    INSERT INTO guests (
        guest_id, first_name, last_name, email, phone, loyalty_tier
    ) VALUES (
        v_id, 'Duplicate', 'Guest', 'amelia.hart@example.com',
        '416-555-0199', 'NONE'
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 11 duplicate guest email was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 11 duplicate guest email: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    INSERT INTO services (service_id, service_name, price, active_flag)
    VALUES (999, 'Invalid Negative Price', -1.00, 'Y');
    DBMS_OUTPUT.PUT_LINE('FAIL 12 negative service price was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 12 negative service price: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER := seq_res_service.NEXTVAL;
BEGIN
    INSERT INTO reservation_services (
        res_service_id, reservation_id, service_id, quantity, service_date
    ) VALUES (
        v_id, 4, 1, 1, TRUNC(SYSDATE) - 19
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 13 duplicate reservation service line was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 13 duplicate service line: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    UPDATE rooms SET status = 'BROKEN' WHERE room_id = 4;
    DBMS_OUTPUT.PUT_LINE('FAIL 14 invalid room status was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 14 invalid room status: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER := seq_payment.NEXTVAL;
BEGIN
    INSERT INTO payments (
        payment_id, reservation_id, amount, method, paid_at, reference_note
    ) VALUES (
        v_id, 1, 0, 'CARD', SYSDATE, 'TEST INVALID PAYMENT'
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 15 zero payment amount was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 15 invalid payment amount: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER := seq_guest.NEXTVAL;
BEGIN
    INSERT INTO guests (
        guest_id, first_name, last_name, email, phone, loyalty_tier
    ) VALUES (
        v_id, 'Tier', 'Test', 'tier.test@example.com',
        '416-555-0198', 'PLATINUM'
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 16 invalid loyalty tier was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 16 invalid loyalty tier: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_id NUMBER := seq_reservation.NEXTVAL;
BEGIN
    INSERT INTO reservations (
        reservation_id, confirmation_code, guest_id, room_id,
        check_in_date, check_out_date, adults, children, status
    ) VALUES (
        v_id, 'TEST-FK-GUEST', 9999, 2,
        TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 22, 1, 0, 'BOOKED'
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 17 missing guest foreign key was accepted.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 17 guest foreign key: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    pkg_hotel.cancel_reservation(1);
    DBMS_OUTPUT.PUT_LINE('FAIL 18 checked-in reservation was cancelled.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 18 cancel non-booked reservation: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    sp_process_checkouts(TRUNC(SYSDATE) - 100);
    DBMS_OUTPUT.PUT_LINE('FAIL 19 checkout procedure accepted a date with no due reservations.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 19 no checkouts due: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_result VARCHAR2(1);
BEGIN
    v_result := fn_room_available(
        2, TRUNC(SYSDATE) + 2, TRUNC(SYSDATE) + 2, NULL
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 20 availability function accepted equal dates: ' || v_result);
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 20 availability invalid date range: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_result VARCHAR2(1);
BEGIN
    v_result := fn_room_available(
        9999, TRUNC(SYSDATE) + 20, TRUNC(SYSDATE) + 22, NULL
    );
    DBMS_OUTPUT.PUT_LINE('FAIL 21 availability function accepted a missing room: ' || v_result);
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 21 availability missing room: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
    v_total NUMBER;
BEGIN
    v_total := fn_reservation_total(999999);
    DBMS_OUTPUT.PUT_LINE('FAIL 22 missing reservation total returned: ' || v_total);
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 22 missing reservation total: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    sp_check_in_reservation(999999);
    DBMS_OUTPUT.PUT_LINE('FAIL 23 check-in accepted a missing reservation.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 23 check-in missing reservation: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    sp_check_in_reservation(1);
    DBMS_OUTPUT.PUT_LINE('FAIL 24 check-in accepted an already checked-in reservation.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 24 check-in non-booked reservation: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    sp_check_in_reservation(2);
    DBMS_OUTPUT.PUT_LINE('FAIL 25 check-in accepted a future arrival.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 25 check-in future arrival: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    UPDATE reservations SET status = 'BOOKED' WHERE reservation_id = 7;
    UPDATE rooms SET status = 'MAINTENANCE' WHERE room_id = 7;
    sp_check_in_reservation(7);
    DBMS_OUTPUT.PUT_LINE('FAIL 26 check-in accepted a maintenance room.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 26 check-in maintenance room: ' || SQLERRM);
        ROLLBACK;
END;
/

DECLARE
BEGIN
    UPDATE reservations SET status = 'BOOKED' WHERE reservation_id = 7;
    UPDATE rooms SET status = 'OCCUPIED' WHERE room_id = 7;
    sp_check_in_reservation(7);
    DBMS_OUTPUT.PUT_LINE('FAIL 27 check-in accepted an occupied room.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS 27 check-in occupied room: ' || SQLERRM);
        ROLLBACK;
END;
/

PROMPT Violation tests complete. PASS lines are expected.
