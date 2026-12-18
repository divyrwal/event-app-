# AIU North Zone Vice Chancellor's Meet 2026–27 — Delegate PWA & Command Portal (`event-app-`)

A full-stack **Progressive Web App (PWA)**, **Dedicated Admin Command Panel**, **Liaison Officer Pocket Checklist**, and **Real-Time API Server** built for the **AIU North Zone Vice Chancellor's Meet 2026–27** (`16–17 March 2027`), hosted by **Integral University, Lucknow**.

---

## Table of Contents

1. [What This System Solves](#what-this-system-solves)
2. [System Architecture](#system-architecture)
3. [Quick Start (Run Locally)](#quick-start-run-locally)
4. [Portals, Demo Accounts & Direct Links](#portals-demo-accounts--direct-links)
5. [Complete Feature Guide (Simple & Clear)](#complete-feature-guide-simple--clear)
6. [How Live GPS & Geofencing Works](#how-live-gps--geofencing-works)
7. [PWA Installation (Android & iOS Safari)](#pwa-installation-android--ios-safari)
8. [API Endpoints Reference](#api-endpoints-reference)
9. [Project Structure](#project-structure)
10. [Production Readiness Notes](#production-readiness-notes)

---

## What This System Solves

Managing 50+ visiting Vice Chancellors, their university teams, security escorts (PSOs), airport pickups, hotel check-ins, and two days of academic sessions usually involves scattered spreadsheets and nonstop phone calls.

This platform unifies everything into **one connected system** styled in **Integral University's official visual theme** (`#0E2A52` Navy, `#C29A45` Gold, `#F6F7F9` Pearl, `#FBFAF5` Ivory):

- **Visiting Vice Chancellors & University Teams** always know their assigned cab, driver phone number, hotel room, schedule, and live updates—and can request medical or personal help anywhere in Lucknow with one tap.
- **Integral University Organisers (Admin)** can monitor every guest's arrival across Lucknow on a live radar, manage cabs/hotels/security protocols, publish approved VCs to the main website, and print sub-committee sheets in one click.
- **Faculty Liaison Officers (`/lo`)** get a focused mobile pocket view showing only their 1–2 assigned guests and a 4-tap checklist.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Frontend["Next.js 15 App Router PWA (Port 3001)"]
        PORTAL["/ · Registration, Team Join & Public Roster"]
        GUEST["/guest · Delegate & Team PWA"]
        ADMIN["/admin · Dedicated Command Panel"]
        LO["/lo · Liaison Officer Pocket Checklist"]
        PRESS["/press/[token] · University Press Photo Drop"]
    end

    subgraph Backend["Node.js + Express + TypeScript API (Port 4000)"]
        REST["REST API (/api/v1)"]
        SSE["Real-Time SSE Stream (/api/v1/events/stream)"]
        GEO["Geofencing Engine (Haversine Distance)"]
        STORE["JSON Showcase Store (data/runtime-store.json)"]
    end

    Frontend -->|HTTPS / JSON| REST
    Frontend <-->|Live Push Updates| SSE
    REST --> GEO
    GEO --> STORE
    REST --> STORE
```

| Part | Stack | Port |
| :--- | :--- | :--- |
| **Web App & PWA** (`apps/web`) | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Service Worker (`sw.js`) | `3001` |
| **API Server** (`apps/api`) | Node.js, Express, TypeScript (`tsx`), Server-Sent Events (SSE), Haversine Geofence Engine | `4000` |

---

## Quick Start (Run Locally)

### Prerequisites
- **Node.js 20+** and **npm 10+**

### 1. Install Dependencies
Run from the root of this repository (`vc-portal/`):

```bash
npm install
```

### 2. Start Both API Server & Next.js PWA Together

```bash
npm run dev
```

This runs both workspaces concurrently:
- **API Server**: `http://localhost:4000/api/v1`
- **Next.js Frontend**: `http://localhost:3001`

> **Tip**: Always run `npm run dev` from the repository root (`vc-portal/`), not inside `apps/web`, so the API server starts alongside the frontend.

### 3. Production Build Check

```bash
npm run build
```

Compiles TypeScript (`@vc-portal/api`) and builds the Next.js production bundle (`@vc-portal/web`).

---

## Portals, Demo Accounts & Direct Links

There is intentionally **no cross-panel switcher** in the top navigation bar so each screen feels identical to what the actual VC, Liaison Officer, or Admin experiences. Use these direct URLs:

| View | URL | Purpose |
| :--- | :--- | :--- |
| **Registration & Public Roster** | `http://localhost:3001/` | VC self-registration, University team join, Sign-in, and Live Main Website Roster preview |
| **Dedicated Admin Panel** | `http://localhost:3001/admin` | Full command center: Radar, Guests, Security, Cabs/Hotels, Stage Protocol, Sub-Committees, Help Desk, and Simple Feature Guide |
| **Liaison Officer View** | `http://localhost:3001/lo` | Mobile escort checklist for each assigned Integral University faculty/officer |
| **Press Photo Drop** | `http://localhost:3001/press/press-pu-2027` | Shareable public photo page for visiting university PROs & social media |

### Pre-Seeded 1-Tap Magic Links (Guest PWA)
Open any of these directly in your browser to experience the Guest PWA as that Vice Chancellor:
- **Prof. Naima Khatoon** (Aligarh Muslim University): `http://localhost:3001/guest?magic=vc-amu-01`
- **Prof. Renu Vig** (Panjab University): `http://localhost:3001/guest?magic=vc-pu-02`
- **Prof. Karamjeet Singh** (Guru Nanak Dev University): `http://localhost:3001/guest?magic=vc-gndu-03`
- **Prof. Ajit Kumar Chaturvedi** (Banaras Hindu University): `http://localhost:3001/guest?magic=vc-bhu-04`

### Demo Sign-In Credentials (`/` → Sign In)
- **VC Login**: `vc@amu.ac.in` (or `vc@pu.ac.in`, `vc@gndu.ac.in`, `vc@bhu.ac.in`)
- **University Team Login**: `ps.vc@amu.ac.in` or `registrar@pu.ac.in`
- **Admin Login**: `admin@iul.ac.in`
- **Institution Join Code (for Team Join tab)**: `IUL-AMU-2027` (or `IUL-PU-2027`, `IUL-GNDU-2027`, `IUL-LU-2027`, `IUL-BHU-2027`)

---

## Complete Feature Guide (Simple & Clear)

### 1. VC Self-Registration & Institution Team Access
- **VC Self-Registration (`/`)**: VCs register with just the essentials (Name, University, Email, Mobile, State, Flight/Train, optional Spouse, Password, and Portrait Upload).
- **Dual-Path University Team Onboarding**:
  1. **Institution Code**: Share a code (e.g., `IUL-AMU-2027`) so the VC's PA, Registrar, or Officer joins the same university workspace immediately.
  2. **Select University + Request Access**: Team members choose their registered university from a dropdown and wait for 1-tap approval by the VC or Admin.

### 2. Controlled Main Website Sync
- Newly registered VCs appear in the public API (`GET /api/v1/public/attendees`).
- In `/admin` → **Guests**, choose between **1-Click Approval Mode** (recommended so test/unverified entries don't publish publicly) or **Auto-Publish Mode**.

### 3. Full Guest Self-Service Editing (`/guest`)
- **Today & Arrivals**: View assigned university car (`Car Number`, `Car Model`, `Driver Name & 1-Tap Call`), hotel & room status (`Mark Reached` / `Luggage & Checkout`), live Lucknow GPS sharing, and assigned Stage Speaking Role.
- **Edit Profile**: Update full name, designation, university, state, email, mobile number, and portrait photo anytime.
- **Flights & Team**: Update arrival mode (`Air / Rail / Own Car`), flight/train numbers, timings, and add/remove **Spouse or Accompanying Guests**.
- **Security & Hospitality (Post-Registration)**: Set **Security Tier** (`Standard VIP`, `Accompanied by PSO`, `State Police / Pilot Escort`, `Z/Y-Category`), PSO details, **Need-to-Know Privacy Mode**, Dietary preference (`Vegetarian`, `Sattvic`, `No Onion / No Garlic`), Beverage, Mobility/Seating access, and Newspaper.
- **Silent PA Mode**: Send quiet requests during live sessions (e.g., *"Send car to Auditorium Porch in 10 mins"*, *"Print revised speech"*) straight to the Liaison Officer without disturbing the hall.
- **Offline Session Briefcase**: Read and save the *2-Day Schedule*, *AIU General Body Meeting Notes*, *Integral Campus Wayfinder*, and *Integral University Fact Sheet* for offline access.

### 4. Across-Lucknow Personal Help & Medical Support
- Persistent **"Need Help / Medical Support"** button available anywhere in Lucknow (Airport, Hotel, City, or Campus).
- Captures the guest's **live GPS coordinates** + category (`Medical Support / IIMSR 1,100-Bed Hospital`, `Personal Help`, `Cab Issue`, `Hotel Issue`, `Security Escort`) and raises an urgent alert banner in `/admin` (`OPEN → DISPATCHED → RESOLVED`).

### 5. Dedicated Admin Command Panel (`/admin`)
- **Lucknow Live Radar & Airport QR Desk**: Real-time Lucknow map showing LKO Airport, partner hotels (Taj Mahal, Hyatt Regency, Vivanta, IUL Guest House), Integral University Campus, open SOS pins, Airport QR check-in, and simulation buttons (`Step LKO → Hotel` and `Trigger 2km Porch Alert`).
- **1-Click WhatsApp Share (`wa.me`)**: Opens WhatsApp Web pre-filled with the VC's 1-Tap Magic Link, car/driver details, hotel/room, and liaison contact (zero WhatsApp API cost).
- **Proxy / Nominee Substitution**: If a VC sends their Pro-VC or Registrar at the last minute, 1 click swaps the attending person while keeping their existing hotel room, cab, driver, and liaison intact.
- **Need-to-Know Privacy Shield**: Hides protected dignitaries' hotel room numbers and live GPS from general sub-committee sheets and peer lists.
- **Stage Whisper Readiness Strip**: Track every dais speaker across `En Route → In VIP Green Room → Seated on Dais → Memento Ready` and push stage turn alerts straight to their PWA.
- **Sub-Committees & 1-Click Printable Sheets**:
  - **Catering**: Total headcount, spouse/companion count, dietary breakdown, and VIP lounge preferences.
  - **Registration**: Delegate QR pass and kit/lanyard handover checklist.
  - **Transport**: Airport/station pickup roster sorted by arrival time.
  - **Media**: Upload & tag photos per university to generate instant shareable `/press/[token]` links.
- **Feature Guide (Simple)**: Built-in plain-English documentation tab right inside `/admin`.

### 6. Liaison Officer Pocket Checklist (`/lo`)
- Dedicated mobile view for Integral University escorts showing only their assigned 1–2 VCs, a **4-tap checklist** (`Cab Dispatched → Met at Gate → Reached Hotel → Welcome Kit Given`), Silent PA alerts, and 1-tap calls to VC, Driver, and Hotel Desk.

---

## How Live GPS & Geofencing Works

The geofence engine in `apps/api/src/store.ts` calculates real **Haversine distance** (in meters) on every location ping (`POST /api/v1/tracking/ping` or `POST /api/v1/tracking/simulate-step/:id`):

1. **LKO Airport Zone (`<= 1,200m`)**: Updates status to `AT_AIRPORT`.
2. **Assigned Hotel Geofence (`<= 300m`)**: Automatically transitions the VC to **`REACHED_HOTEL`**, updates `hotel.checkInStatus`, ticks `loChecklist.reachedHotel`, sends a welcome notification to the Guest PWA, and updates the Admin Panel live via SSE.
3. **Kursi Road 2 km Approach (`<= 2,000m` from Campus)**: Triggers a **5-Minute Porch Alert** (`porchAlertSent = true`) notifying the Liaison Officer and Admin so the bouquet and welcome team are ready at the porch before arrival.
4. **Integral University Campus (`<= 500m`)**: Updates status to `AT_VENUE`.

---

## PWA Installation (Android & iOS Safari)

- **Android (Chrome / Edge)**: Shows the standard **"Install App"** prompt / menu option and installs cleanly via `public/manifest.json` and `public/sw.js`.
- **iOS (iPhone / iPad)**: Open the site in **Safari**, tap the **Share (`□↑`)** button, and select **"Add to Home Screen"**.
  - *Note*: On physical iOS devices, Service Workers, offline caching, and Web Push Notifications require **HTTPS** (a deployed domain or HTTPS tunnel).

---

## API Endpoints Reference

Base URL: `http://localhost:4000/api/v1`

### Public & Real-Time
- `GET /health` — Server health check
- `GET /events/stream` — Server-Sent Events stream (`state_updated`, `location_updated`, `porch_alert`, `urgent_help_alert`)
- `GET /public/attendees` — Approved VCs & universities for main website sync
- `GET /public/institutions` — Registered institutions & hotel properties
- `GET /public/press/:token` — Public University Press Photo Drop data

### Authentication & Onboarding
- `POST /auth/register/vc` — Self-register a Vice Chancellor & create university workspace
- `POST /auth/register/team` — Join by `institutionCode` or request approval by `institutionId`
- `POST /auth/login` — Sign in (`VC`, `TEAM_MEMBER`, or `ADMIN`)
- `GET /auth/magic/:token` — Resolve 1-Tap Magic Link token

### Guest PWA
- `GET /guest/:delegateId/dashboard` — Full dashboard payload (enforces `restrictedPrivacy` on peers)
- `PUT /guest/:delegateId/travel` — Update profile, photo, travel itinerary, companions, lounge preferences, and security profile
- `POST /guest/:delegateId/silent-request` — Send Silent PA request to LO & Admin
- `POST /guest/:delegateId/arrival-action` — `MARK_REACHED_HOTEL` or `REQUEST_LUGGAGE_CHECKOUT`
- `POST /tracking/ping` — Submit live GPS coordinates
- `POST /help-alerts` — Submit City-Wide Medical or Personal Help alert with GPS

### Liaison Officer & Admin
- `GET /lo/dashboard?officer=...` — Liaison Officer assigned delegates & Silent PA requests
- `PATCH /lo/:delegateId/checklist` — Toggle 4-step LO escort checklist
- `GET /admin/overview` — Full Command Center payload
- `PATCH /admin/settings` — Toggle `autoPublishWebsite`
- `PATCH /admin/delegates/:id` — Edit delegate, cab, hotel, security, or website visibility
- `POST /admin/delegates/:id/substitute` — Proxy / Nominee substitution
- `PATCH /admin/team/:memberId` — Approve/reject university team access requests
- `POST /admin/scan-qr` — Airport Terminal / Kit QR check-in
- `POST /admin/protocol` & `PATCH /admin/protocol/:id` — Dais seating, Stage Whisper readiness, and turn notifications
- `POST /admin/press-photos` — Upload & tag Press Photo Drop
- `PATCH /admin/help-alerts/:id` & `PATCH /admin/silent-requests/:id` — Update alert & PA request statuses
- `POST /admin/announcements` — Push live broadcast announcement
- `POST /tracking/simulate-step/:delegateId` — Demo route simulation (`0..3` LKO → Hotel, `4` 2km Porch Alert)
- `POST /admin/reset-demo` — Reset store to initial seed data

---

## Project Structure

```text
vc-portal/
├── package.json                    # Workspace scripts (npm run dev / npm run build)
├── README.md
├── apps/
│   ├── api/                        # Express + TypeScript API Server (Port 4000)
│   │   └── src/
│   │       ├── types.ts            # Shared domain interfaces & enums
│   │       ├── seed.ts             # North Zone universities, hotels, landmarks & mock data
│   │       ├── store.ts            # File-backed store, SSE pub/sub & Haversine geofencing
│   │       └── server.ts           # REST + SSE endpoints
│   │
│   └── web/                        # Next.js 15 App Router PWA (Port 3001)
│       ├── app/
│       │   ├── page.tsx            # Registration, Team Join, Sign-In & Public Roster
│       │   ├── guest/page.tsx      # Systematic 5-Tab Delegate PWA
│       │   ├── admin/page.tsx      # Dedicated Admin Command Panel + Feature Guide
│       │   ├── lo/page.tsx         # Liaison Officer Pocket Checklist
│       │   └── press/[token]/      # University Press Photo Drop Page
│       ├── components/
│       │   ├── PortalNavbar.tsx    # Dual-corner Integral + AIU navbar & SW registration
│       │   ├── DelegateAvatar.tsx  # Photo or Navy/Gold monogram fallback
│       │   └── LucknowRadarMap.tsx # Live Lucknow coordinate radar map
│       ├── lib/
│       │   ├── api.ts              # REST client & SSE subscriber
│       │   └── types.ts            # Frontend types & status labels
│       └── public/
│           ├── manifest.json       # PWA manifest
│           ├── sw.js               # Service Worker (offline cache + push handler)
│           └── assets/             # Integral University & AIU logos and campus images
```

---

## Production Readiness Notes

This prototype runs cleanly on a local JSON store (`data/runtime-store.json`) for fast showcasing. Before deploying for live event day (`16–17 March 2027`):

1. **Database**: Replace the JSON store with **PostgreSQL + Prisma** (and **Redis** for live GPS coordinates).
2. **Authentication**: Add `bcrypt` password hashing, signed `httpOnly` JWT cookies, and SMS/Email OTP verification.
3. **Driver App + Street Maps**: Add a dedicated `/driver` GPS stream (since mobile browsers pause background GPS when a passenger locks their phone) and swap the SVG radar for **Leaflet + OpenStreetMap** or **Google Maps**.
4. **HTTPS + iOS Icons**: Deploy behind HTTPS and add `appleWebApp` metadata + a `180×180` solid-background Apple Touch Icon for smooth iPhone Home Screen installation.
