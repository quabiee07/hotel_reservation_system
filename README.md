# Hotel Reservation System

Oracle/PLSQL-backed hotel reservation system (one property). Core booking rules, overlap prevention, audit trail, and checkout logic live in the database; Node/Express exposes a thin API and React provides the front-desk UI.

## Structure

- `db/` — Oracle DDL/scripts (tables, sequences, indexes, triggers, procedures, functions, `pkg_hotel`)
- `api/` — Express API calling the Oracle package/procedures
- `frontend/` — React (Vite) front-desk UI

## Prerequisites

Compile the scripts in `db/` against your PDB using SQL Developer **Run Script** (F5) in this order:

1. `01_tables.sql`
2. `02_sequences.sql`
3. `03_indexes.sql`
4. `10_trg_audit.sql`
5. `30_fn_room_available.sql`
6. `31_fn_reservation_total.sql`
7. `20_sp_process_checkouts.sql`
8. `21_sp_book_reservation.sql`
9. `22_sp_check_in.sql`
10. `40_pkg_hotel.sql`
11. `11_trg_overlap.sql`
12. `04_data.sql` — seed data
13. `05_violations.sql` — optional expected-failure tests

`00_drop.sql` resets the schema when you need to start over. Run the database triggers, functions, procedures and package before `04_data.sql` or `05_violations.sql`; numeric filename order alone is not the compile order because the seed/test scripts are numbered early for readability.

`db/04_data.sql` seeds room types, rooms, guests, services, reservations, reservation services, payments, housekeeping history and audit rows. It includes a due arrival for the check-in screen. `db/05_violations.sql` demonstrates expected failures and rolls back every test.

The API expects these objects to exist:

- `pkg_hotel` (spec + body)
- `sp_book_reservation`, `sp_process_checkouts`, `sp_check_in_reservation`
- `fn_room_available`, `fn_reservation_total`
- triggers: `trg_reservations_audit`, `trg_room_overlap`

## Running locally

### API
```bash
cd api
cp .env.example .env
# edit .env: DB_USER, DB_PASSWORD, DB_CONNECT=oracle1.centennialcollege.ca:1521/ORACLE1PDB1
npm install
npm run dev            # http://localhost:4000
```

`.env` flags:
- `DB_DISABLED=false` to enable live Oracle access (`true` disables the pool).
- `DB_CONNECT` uses the service name: `oracle1.centennialcollege.ca:1521/ORACLE1PDB1`.

### Frontend
```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (proxies /api to :4000)
```

The UI checks `/api/health`; if Oracle is unreachable it shows a banner but still renders.

## Deploying to Vercel

The API and frontend deploy as two separate Vercel projects.

### Live deployments

- Frontend: https://hotel-reservation-ui-six.vercel.app
- API: https://hotel-reservation-api-sand.vercel.app
- API health: https://hotel-reservation-api-sand.vercel.app/api/health

Deployment protection is disabled so both deployments are publicly reachable.

### API project
```bash
cd api
vercel link --yes --project hotel-reservation-api
vercel env add DB_USER production
vercel env add DB_PASSWORD production
vercel env add DB_CONNECT production
vercel env add DB_DISABLED production       # false
vercel env add DB_POOL_MIN production       # 0
vercel env add DB_POOL_MAX production       # 2
vercel env add DB_POOL_INCREMENT production # 1
vercel --prod
```

Do not set `PORT`; Vercel provides it. The Express app is deployed as one function, and `GET /api/health` should report `{"ok":true,"db":"connected"}`.

### Frontend project
```bash
cd frontend
vercel link --yes --project hotel-reservation-ui
vercel env add VITE_API_BASE production     # https://hotel-reservation-api-sand.vercel.app/api
vercel --prod
```

`frontend/vercel.json` rewrites SPA routes to `index.html`. The frontend calls the API directly, so `VITE_API_BASE` must include the `/api` suffix.

## API ↔ PL/SQL mapping

| Endpoint | Method | PL/SQL target |
|---|---|---|
| `/api/health` | GET | `SELECT 1 FROM dual` |
| `/api/availability` | GET | `pkg_hotel.get_available_rooms(...)` + room metadata |
| `/api/bookings` | POST | `sp_book_reservation(...)` |
| `/api/bookings/arrivals` | GET | due `BOOKED` reservations |
| `/api/bookings/:id` | DELETE | `pkg_hotel.cancel_reservation(...)` |
| `/api/bookings/:id/check-in` | POST | `sp_check_in_reservation(...)` |
| `/api/guests` | GET | guest lookup query |
| `/api/guests/:id` | GET | guest + reservations with `fn_reservation_total` |
| `/api/checkout` | POST | `sp_process_checkouts(...)` / `pkg_hotel.process_checkouts` |
| `/api/audit` | GET | `audit_log` read |

### Request shapes

```jsonc
// POST /api/bookings
{ "guestId": 1, "roomId": 12, "checkIn": "2026-05-01", "checkOut": "2026-05-04", "adults": 2, "children": 0 }

// POST /api/checkout  — batch; processes CHECKED_IN due by asOf
{ "asOf": "2026-05-04" }
```

Oracle application errors (`ORA-200xx`) and constraint violations are returned as `400` with a readable message. A down/disabled database returns `503`.
