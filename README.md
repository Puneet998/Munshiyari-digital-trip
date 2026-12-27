# Munsiyari Retreat Connect 2026

A mobile-first, offline-capable PWA trip management platform for the 20-participant Munsiyari Leadership Retreat 2026.

## Architecture

- `client/` — React + Vite + Tailwind CSS + React Router + Dexie.js (IndexedDB) + `vite-plugin-pwa` + Leaflet + Socket.IO Client (JavaScript only)
- `server/` — Node.js + Express + Socket.IO + Mongoose (MongoDB) + Multer local uploads

## Setup Instructions

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
# Edit .env with your MONGODB_URI and ADMIN_SECRET_KEY
npm install
npm run seed
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```

## Security & Privacy Notes
- **Mobile-Number-Only Login**: Convenience access for a closed, trusted trip group (no OTP, no password, no PIN). It does not prove identity and never grants administrator privileges.
- **Admin Access**: Protected separately via `x-admin-key` header matching `ADMIN_SECRET_KEY` on the server.
- **Location Sharing**: Strictly opt-in via browser Geolocation `watchPosition()`. Stops when the user clicks Stop Sharing or logs out.
- **Emergency Center**: Accessible at `/emergency` even without logging in, and cached offline in IndexedDB.
