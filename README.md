# Pharmacy Delivery Management System (MVP)

Multi-pharmacy delivery management:

- **Web** (`apps/web`) — pharmacy staff + admin dashboard + API (Next.js)
- **Driver** (`apps/driver`) — Expo mobile app for assigned deliveries, maps, QR scan
- **Shared** (`packages/shared`) — Zod schemas and status enums
- **PostgreSQL** via Docker Compose + Prisma

Product plan (single doc, including support chat): see [PLAN.md](./PLAN.md).
Production deploy checklist: see [DEPLOY.md](./DEPLOY.md).

## Quick start

### 1. Install

```bash
npm install
npm run install:driver
```

The Expo driver app is installed separately so its React Native React version does not conflict with Next.js.

### 2. Start database

```bash
npm run docker:up
```

### 3. Configure env

`apps/web/.env` is already set for local Docker Postgres. Copy from `.env.example` if needed.

For a physical phone with Expo Go, set `apps/driver/.env`:

```env
EXPO_PUBLIC_API_URL=http://YOUR_LAN_IP:3000
```

### 4. Migrate + seed

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

When prompted for a migration name, use `init`.

### 5. Run apps

```bash
npm run dev:web
npm run dev:driver
```

- Web: http://localhost:3000
- Driver: Expo Dev Tools / Expo Go

## Demo accounts

Password for all: `password123`

| Role | Email |
|------|-------|
| Super admin | `admin@pdms.demo` |
| Pharmacy admin | `admin@greenleaf.demo` |
| Pharmacy staff | `staff@greenleaf.demo` |
| Driver | `driver1@greenleaf.demo` |

There are two seed pharmacies: **Greenleaf Pharmacy** and **Riverside Care Pharmacy**.

## Workflow

1. Staff creates a patient
2. Staff creates an order (QR payload generated)
3. Staff/admin assigns an available driver
4. Driver opens the Expo app, starts delivery, navigates
5. Driver scans QR / enters order code and confirms delivery (time + GPS)
6. Pharmacy/admin track status timeline on the web app

## Admin features

- **Add drivers**: Admin only (`SUPER_ADMIN` / `PHARMACY_ADMIN`) via **Admin → Add drivers**. Pharmacy staff cannot create driver accounts.
- **Live map**: **Admin → Live map** shows driver GPS pins (updates every 5s). Drivers must be signed into the Expo app with location permission.

## Smoke checklist

- [ ] Login as `staff@greenleaf.demo`
- [ ] Add patient and create order
- [ ] Assign `driver1@greenleaf.demo`
- [ ] Login in Expo as driver, allow location, start delivery, navigate, complete with QR `PDMS:ORD-...`
- [ ] Confirm status timeline updates on order detail
- [ ] Login as `admin@pdms.demo`, open **Live map**, confirm driver pin
- [ ] Confirm only admin can use **Add drivers**

## Out of scope (later)

Analytics reports, push notifications, payments.
