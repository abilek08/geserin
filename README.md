# GESERIN POS

Point of Sale (POS) ecosystem designed for multi-portal access (Cashier, Admin, Self-Order) with an Express 5 TypeScript backend, Next.js 15 frontend, and an Electron desktop client.

## TL;DR

- **Backend**: Express 5, TypeScript, Node.js native `node:sqlite`, Zod.
- **Frontend**: Next.js 15, React 19, Tailwind CSS.
- **Desktop**: Electron wrapper with offline-fallback.
- **Portals**:
  - `Order / Self-Order`: Digital menu & table ordering (`/order`, `/pesan`).
  - `Kasir`: Fast cashier checkout, cash, change & order queue (`/kasir`).
  - `Admin`: Inventory, revenue/profit analytics, vouchers, staff accounts (`/admin`).

## Tech Stack

- **Runtime**: Node.js >= 22.6 (native `node:sqlite` + `--experimental-strip-types`)
- **Backend**: Express 5.2, Helmet, CORS, Express Rate Limit, Zod
- **Frontend**: Next.js 15.1, React 19, Lucide Icons, Tailwind CSS v4
- **Database**: SQLite (`database.db` via `DatabaseSync`)
- **Desktop**: Electron

## Quick Start

### 1. Clone & Setup

```bash
git clone https://github.com/abilek08/geserin.git
cd geserin
npm install
cp .env.example .env
```

### 2. Run Backend (Port 8080 / 1234)

```bash
# Development (watch mode)
npm run dev

# Production
npm start
```

### 3. Run Frontend (Port 3000)

```bash
cd frontend
npm install
npm run dev
```

### 4. Run Desktop App (Optional)

```bash
cd desktop
npm install
npm start
```

## Default Accounts

| Role | Username | Password | Accessible Portals |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Admin & Kasir |
| **Kasir** | `caitly` | `kasir123` | Kasir only |

## Verification

```bash
# Typecheck backend
npm run typecheck

# Run test suite
npm run test

# Typecheck frontend
npm --prefix frontend run typecheck
```

## License

MIT
