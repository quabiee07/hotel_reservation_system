-- COMP214 — Advanced Database Concepts
-- Term Project: Hotel Reservation System
-- File: 04_data.sql

SET SERVEROUTPUT ON;
SELECT USER AS connected_as, SYSDATE AS run_on FROM dual;


DELETE FROM reservation_services;
DELETE FROM payments;
DELETE FROM housekeeping_log;
DELETE FROM reservations;
DELETE FROM audit_log;
DELETE FROM services;
DELETE FROM rooms;
DELETE FROM room_types;
DELETE FROM guests;

INSERT INTO room_types (room_type_id, type_name, base_rate, max_occupancy, description)
VALUES (1, 'Standard Queen', 149.00, 2, 'One queen bed, city view');

INSERT INTO room_types (room_type_id, type_name, base_rate, max_occupancy, description)
VALUES (2, 'Deluxe King', 189.00, 2, 'One king bed, work desk');

INSERT INTO room_types (room_type_id, type_name, base_rate, max_occupancy, description)
VALUES (3, 'Double Queen', 229.00, 4, 'Two queen beds, family friendly');

INSERT INTO room_types (room_type_id, type_name, base_rate, max_occupancy, description)
VALUES (4, 'Executive Suite', 329.00, 4, 'Separate living area, corner suite');

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (1, '101', 1, 1, 'AVAILABLE', 'Near elevator');

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (2, '102', 1, 1, 'AVAILABLE', NULL);

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (3, '103', 2, 1, 'AVAILABLE', 'Quiet side');

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (4, '104', 3, 1, 'AVAILABLE', NULL);

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (5, '201', 1, 2, 'AVAILABLE', NULL);

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (6, '202', 2, 2, 'AVAILABLE', 'Quiet side');

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (7, '203', 2, 2, 'AVAILABLE', NULL);

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (8, '204', 3, 2, 'AVAILABLE', 'Family room');

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (9, '301', 4, 3, 'AVAILABLE', 'Corner suite');

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (10, '302', 4, 3, 'AVAILABLE', 'Corner suite');

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (11, '303', 2, 3, 'AVAILABLE', NULL);

INSERT INTO rooms (room_id, room_number, room_type_id, floor, status, notes)
VALUES (12, '304', 3, 3, 'AVAILABLE', 'Recently renovated');

INSERT INTO guests (guest_id, first_name, last_name, email, phone, loyalty_tier, created_at)
VALUES (1, 'Amelia', 'Hart', 'amelia.hart@example.com', '416-555-0101', 'GOLD', TRUNC(SYSDATE) - 365);

INSERT INTO guests (guest_id, first_name, last_name, email, phone, loyalty_tier, created_at)
VALUES (2, 'Noah', 'Bennett', 'noah.bennett@example.com', '416-555-0102', 'SILVER', TRUNC(SYSDATE) - 180);

INSERT INTO guests (guest_id, first_name, last_name, email, phone, loyalty_tier, created_at)
VALUES (3, 'Maya', 'Chen', 'maya.chen@example.com', '416-555-0103', 'GOLD', TRUNC(SYSDATE) - 90);

INSERT INTO guests (guest_id, first_name, last_name, email, phone, loyalty_tier, created_at)
VALUES (4, 'Liam', 'O''Connor', 'liam.oconnor@example.com', '416-555-0104', 'NONE', TRUNC(SYSDATE) - 60);

INSERT INTO guests (guest_id, first_name, last_name, email, phone, loyalty_tier, created_at)
VALUES (5, 'Sofia', 'Martinez', 'sofia.martinez@example.com', '416-555-0105', 'SILVER', TRUNC(SYSDATE) - 30);

INSERT INTO guests (guest_id, first_name, last_name, email, phone, loyalty_tier, created_at)
VALUES (6, 'Ethan', 'Brooks', 'ethan.brooks@example.com', '416-555-0106', 'NONE', TRUNC(SYSDATE) - 7);

INSERT INTO services (service_id, service_name, price, active_flag)
VALUES (1, 'Breakfast Buffet', 18.00, 'Y');

INSERT INTO services (service_id, service_name, price, active_flag)
VALUES (2, 'Airport Transfer', 45.00, 'Y');

INSERT INTO services (service_id, service_name, price, active_flag)
VALUES (3, 'Spa Access', 60.00, 'Y');

INSERT INTO services (service_id, service_name, price, active_flag)
VALUES (4, 'Late Checkout', 25.00, 'Y');

INSERT INTO services (service_id, service_name, price, active_flag)
VALUES (5, 'Covered Parking', 15.00, 'Y');

INSERT INTO reservations (
    reservation_id, confirmation_code, guest_id, room_id,
    check_in_date, check_out_date, adults, children, status,
    total_amount, created_at
) VALUES (
    1, 'HTL-SEED-001', 1, 1,
    TRUNC(SYSDATE) - 2, TRUNC(SYSDATE), 2, 0, 'BOOKED',
    0, TRUNC(SYSDATE) - 10
);

INSERT INTO reservations (
    reservation_id, confirmation_code, guest_id, room_id,
    check_in_date, check_out_date, adults, children, status,
    total_amount, created_at
) VALUES (
    2, 'HTL-SEED-002', 2, 3,
    TRUNC(SYSDATE) + 5, TRUNC(SYSDATE) + 8, 2, 0, 'BOOKED',
    0, TRUNC(SYSDATE) - 3
);

INSERT INTO reservations (
    reservation_id, confirmation_code, guest_id, room_id,
    check_in_date, check_out_date, adults, children, status,
    total_amount, created_at
) VALUES (
    3, 'HTL-SEED-003', 3, 8,
    TRUNC(SYSDATE) + 10, TRUNC(SYSDATE) + 13, 2, 2, 'BOOKED',
    0, TRUNC(SYSDATE) - 2
);

INSERT INTO reservations (
    reservation_id, confirmation_code, guest_id, room_id,
    check_in_date, check_out_date, adults, children, status,
    total_amount, created_at
) VALUES (
    4, 'HTL-SEED-004', 4, 5,
    TRUNC(SYSDATE) - 20, TRUNC(SYSDATE) - 17, 1, 0, 'BOOKED',
    0, TRUNC(SYSDATE) - 30
);

INSERT INTO reservations (
    reservation_id, confirmation_code, guest_id, room_id,
    check_in_date, check_out_date, adults, children, status,
    total_amount, created_at
) VALUES (
    5, 'HTL-SEED-005', 5, 10,
    TRUNC(SYSDATE) + 3, TRUNC(SYSDATE) + 5, 2, 0, 'BOOKED',
    0, TRUNC(SYSDATE) - 5
);

INSERT INTO reservations (
    reservation_id, confirmation_code, guest_id, room_id,
    check_in_date, check_out_date, adults, children, status,
    total_amount, created_at
) VALUES (
    6, 'HTL-SEED-006', 6, 6,
    TRUNC(SYSDATE) + 15, TRUNC(SYSDATE) + 18, 2, 0, 'BOOKED',
    0, TRUNC(SYSDATE) - 1
);

INSERT INTO reservations (
    reservation_id, confirmation_code, guest_id, room_id,
    check_in_date, check_out_date, adults, children, status,
    total_amount, created_at
) VALUES (
    7, 'HTL-SEED-007', 6, 7,
    TRUNC(SYSDATE), TRUNC(SYSDATE) + 3, 1, 0, 'BOOKED',
    0, TRUNC(SYSDATE) - 6
);

UPDATE reservations SET status = 'CHECKED_IN' WHERE reservation_id = 1;
UPDATE reservations SET status = 'CHECKED_OUT' WHERE reservation_id = 4;
UPDATE reservations SET status = 'CANCELLED' WHERE reservation_id = 5;
UPDATE rooms SET status = 'OCCUPIED' WHERE room_id = 1;

INSERT INTO reservation_services (res_service_id, reservation_id, service_id, quantity, service_date)
VALUES (1, 1, 1, 2, TRUNC(SYSDATE) - 1);

INSERT INTO reservation_services (res_service_id, reservation_id, service_id, quantity, service_date)
VALUES (2, 3, 3, 2, TRUNC(SYSDATE) + 11);

INSERT INTO reservation_services (res_service_id, reservation_id, service_id, quantity, service_date)
VALUES (3, 4, 1, 2, TRUNC(SYSDATE) - 19);

INSERT INTO reservation_services (res_service_id, reservation_id, service_id, quantity, service_date)
VALUES (4, 4, 2, 1, TRUNC(SYSDATE) - 20);

INSERT INTO reservation_services (res_service_id, reservation_id, service_id, quantity, service_date)
VALUES (5, 4, 5, 3, TRUNC(SYSDATE) - 20);

INSERT INTO reservation_services (res_service_id, reservation_id, service_id, quantity, service_date)
VALUES (6, 6, 4, 1, TRUNC(SYSDATE) + 18);

MERGE INTO reservations r
USING (
    SELECT res.reservation_id,
           (TRUNC(res.check_out_date) - TRUNC(res.check_in_date)) * rt.base_rate
           + NVL(svc.services_total, 0) AS calculated_total
    FROM reservations res
    JOIN rooms rm ON rm.room_id = res.room_id
    JOIN room_types rt ON rt.room_type_id = rm.room_type_id
    LEFT JOIN (
        SELECT rs.reservation_id,
               SUM(s.price * rs.quantity) AS services_total
        FROM reservation_services rs
        JOIN services s ON s.service_id = rs.service_id
        GROUP BY rs.reservation_id
    ) svc ON svc.reservation_id = res.reservation_id
) q
ON (r.reservation_id = q.reservation_id)
WHEN MATCHED THEN
    UPDATE SET r.total_amount = CASE
        WHEN r.status = 'CANCELLED' THEN 0
        ELSE q.calculated_total
    END;

INSERT INTO payments (payment_id, reservation_id, amount, method, paid_at, reference_note)
VALUES (1, 1, 100.00, 'CARD', TRUNC(SYSDATE) - 2, 'Deposit');

INSERT INTO payments (payment_id, reservation_id, amount, method, paid_at, reference_note)
VALUES (2, 4, fn_reservation_total(4), 'CARD', TRUNC(SYSDATE) - 17, 'Final payment');

INSERT INTO housekeeping_log (log_id, room_id, old_status, new_status, changed_at, changed_by)
VALUES (1, 1, 'AVAILABLE', 'OCCUPIED', TRUNC(SYSDATE) - 2, USER);

INSERT INTO housekeeping_log (log_id, room_id, old_status, new_status, changed_at, changed_by)
VALUES (2, 5, 'OCCUPIED', 'AVAILABLE', TRUNC(SYSDATE) - 17, USER);

COMMIT;

DECLARE
    PROCEDURE restart_seq(p_seq VARCHAR2, p_table VARCHAR2, p_col VARCHAR2) IS
        v_next NUMBER;
    BEGIN
        EXECUTE IMMEDIATE
            'SELECT NVL(MAX(' || p_col || '), 0) + 1 FROM ' || p_table
            INTO v_next;
        EXECUTE IMMEDIATE
            'ALTER SEQUENCE ' || p_seq || ' RESTART START WITH ' || v_next;
    END;
BEGIN
    restart_seq('seq_room_type', 'room_types', 'room_type_id');
    restart_seq('seq_room', 'rooms', 'room_id');
    restart_seq('seq_guest', 'guests', 'guest_id');
    restart_seq('seq_reservation', 'reservations', 'reservation_id');
    restart_seq('seq_payment', 'payments', 'payment_id');
    restart_seq('seq_res_service', 'reservation_services', 'res_service_id');
    restart_seq('seq_housekeeping', 'housekeeping_log', 'log_id');
    restart_seq('seq_audit', 'audit_log', 'log_id');
END;
/

PROMPT Seed data loaded.

SELECT 'room_types' AS table_name, COUNT(*) AS row_count FROM room_types
UNION ALL
SELECT 'rooms', COUNT(*) FROM rooms
UNION ALL
SELECT 'guests', COUNT(*) FROM guests
UNION ALL
SELECT 'services', COUNT(*) FROM services
UNION ALL
SELECT 'reservations', COUNT(*) FROM reservations
UNION ALL
SELECT 'reservation_services', COUNT(*) FROM reservation_services
UNION ALL
SELECT 'payments', COUNT(*) FROM payments
UNION ALL
SELECT 'housekeeping_log', COUNT(*) FROM housekeeping_log
UNION ALL
SELECT 'audit_log', COUNT(*) FROM audit_log
ORDER BY table_name;
