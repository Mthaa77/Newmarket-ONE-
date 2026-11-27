# NEWMARKET ONE — Carter Retail OS (Interactive Prototype)

**NEWMARKET ONE** is a frontend-only interactive enterprise retail-property management prototype built for **Mall at Newmarket, Alberton, South Africa**, proposed by **Kabelo Kadiaka** and **Sihle Makama** (*Carter Retail OS*).

> **Important Prototype Notice:** All tenant brands, units, lease reference IDs, ZAR financial figures, floor plans, and timestamps (seeded around **26 November 2026 SAST**) are **100% fictional DEMO fixtures**. No external backends, email/SMS providers, authentication servers, or live AI/BMS integrations are active.

---

## Architecture & Stack

- **Framework:** Next.js 15 App Router, React 19, TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS v4 (`dark` / `light` theme variables), Lucide React icons, Recharts data visualizations, Three.js WebGL 3D Architectural Mall Twin
- **Persistence & Localization:** Versioned browser `localStorage` (`newmarket_one_demo_state_v1`), `en-ZA` locale, `Africa/Johannesburg` timezone, South African Rand (`ZAR / R`), square metres (`m²`)
- **Pure Domain Logic (`/lib/domain.ts`):** Derived occupancy/KPI calculations, RBAC permission checks, maintenance workflow transitions, exhibition overlap validation, and RFC 4180 formula-safe CSV escaping — unit-tested with `node:test` (`lib/domain.test.ts`).

---

## Future Production Integration Points

The UI reads and mutates state exclusively through `/lib/store.tsx` and `/lib/adapters.ts` (`PlatformAdapter`), enabling direct replacement of `LocalDemoAdapter` with an HTTP adapter targeting:

1. **Edge & Static Shell:** Cloudflare Workers serving static assets & regional routing
2. **Authentication:** Amazon Cognito (`af-south-1` Cape Town) using OAuth 2.0 Authorization Code + PKCE (replacing the simulated role switcher)
3. **REST API & Persistence:** AWS API Gateway HTTP API + Lambda + Amazon RDS PostgreSQL (`af-south-1`) with Row-Level Security and transactional outbox
4. **Media & Compliance Vault:** Private Amazon S3 buckets with presigned uploads and malware scan gates

---

## Workspaces Included

1. **Command Centre (`/`)** — Role-aware home: Management Dashboard, Executive Portfolio Summary, Mobile-First Store Manager Home, and Contractor Assigned Work Orders.
2. **Tenants & Units (`/tenants`)** — 66 fictional Newmarket units + 28 Alberton Crossing units, keeping `Unit` physical geometry distinct from `Occupancy` trading records, with 6-tab drawer, add/edit/close occupancy, and CSV export.
3. **Mall Map & 3D Twin (`/map`)** — Conceptual 2D SVG floor plan (`viewBox="0 0 1120 720"`) with zoom/pan, 4 semantic layers (`Occupancy`, `Maintenance`, `Leasing`, `Campaigns`), and an interactive Three.js 3D Architectural Twin toggle.
4. **Maintenance (`/maintenance`)** — List/Kanban board, local photo preview creation, SLA indicators, contractor assignment, and full transition validation (`submitted → triaged → assigned → in_progress → awaiting_verification → resolved` + `reopened`).
5. **Marketing Studio (`/campaigns`)** — Seasonal campaigns, calendar/list view, store invitations, offer creative submission, approval queue, and simulated publish.
6. **Communications (`/notices`)** — Draft/publish notices, category audience targeting, live preview, and read/acknowledge receipts.
7. **Exhibitions (`/exhibitions`)** — 4 concourse courts, 14-day availability grid, and real date-overlap conflict detection.
8. **Retail Intelligence (`/reporting`)** — Role-scoped monthly ZAR turnover returns (distinguishing `missing` `null` from `R 0`), Finance verification, trading density (`R/m²`), and formula-safe CSV export.
9. **Leasing & Compliance (`/leasing`)** — Expiry timeline, vacancies, MRI reference disclaimer, and compliance certificate verification.
10. **Security & Operations (`/security`)** — Non-emergency incident log and contractor gate access permits.
11. **Documents (`/documents`)** — Scoped searchable library with local browser upload preview.
12. **Settings & Portfolio (`/settings`)** — Simulated role switcher (9 personas), portfolio comparison, AWS Cape Town blueprint, Demo JSON export, Demo Reset, and a clearly labelled scripted Sustainability/AI concept card.

---

## Running Locally & Resetting Demo Data

```bash
npm install
npx --yes tsx --test lib/domain.test.ts
npm run dev
```

To restore the clean November 2026 baseline at any time, open **Settings & Portfolio → Reset Demo State** and confirm.
