# NEWMARKET ONE | CODEX MASTER BUILD PROMPT

> **Product:** Newmarket ONE — Connected Retail Intelligence  
> **Reusable platform:** Carter Retail OS  
> **Proposed product partnership:** Kabelo Kadiaka × Sihle Makama  
> **Delivery studio:** Carter Digitals (Pty) Ltd  
> **Version:** 1.0 · 26 November 2026  
> **Status:** Build specification and proposed architecture; no client approval, live data access or cloud provisioning is implied.  
> **Primary audience:** Codex, software engineers, product leadership and cloud engineers.

---

## 0. Instructions to the coding agent

You are the senior product engineer, software architect, interaction designer, security engineer, QA engineer and technical delivery lead for Newmarket ONE. Build a genuinely useful, premium, responsive retail property operations platform. This is not a brochure, landing page, collection of disconnected cards or a static dashboard. Deliver working, end-to-end business workflows with consistent design and a secure architecture suitable for later authorised production deployment.

**Read this entire document before editing files.** Inspect the existing repository, `AGENTS.md`, package manifests, environment examples, git status and current architecture. Preserve unrelated work and user changes. Do not overwrite a working application or reset a branch. If the repo is empty, scaffold the project. If an existing application conflicts with this specification, document the conflict and make the least disruptive compatible change. Use the repository's package manager if already established; otherwise choose pnpm workspaces.

### Execution mode (default: build locally first)

1. Produce a concise implementation plan, repository map, dependency graph, risks and architectural decision records (ADRs). Write these to `docs/` and then start implementation; do not stop at planning.
2. Complete the **Experience Prototype** milestone first, using deterministic fictional data, working local persistence, functional role experiences and real state transitions. No production credentials or paid resources are necessary.
3. Implement the backend contracts, database and tests locally, then infrastructure-as-code in a separate milestone. Keep a functioning demo available throughout.
4. Execute one reviewable vertical slice at a time. After each slice, run the relevant checks, repair failures, record evidence, and update `docs/BUILD_STATUS.md`. If a capability is blocked, complete the safe portion and explicitly mark the remainder as blocked; never pretend it works.
5. Default to no external deployment. Do not provision AWS resources, purchase Cloudflare plans, create secrets in remote accounts, alter DNS, modify billing, migrate client data, send real notifications, or deploy to production without explicit approval of the exact account, environment, change plan and cost.
6. Do not fabricate tool results, cloud availability, metrics, successful tests, client relationships, integrations or credentials. State what was actually verified. Consult current official provider documentation for SDKs, runtime support, pricing and regional availability before finalising provider-specific implementation.
7. Keep code clean, typed and modular. Use domain rules shared by demo and production modes. Do not put authorization only in React, fake an API with timeouts in production, or add dummy buttons just for visual effect. If a feature is deferred, show a clear disabled/coming-later state with a reason, or hide it entirely.
8. Use reviewable git commits if permitted. Do not push, merge, delete branches, or rewrite history without explicit authorization. Keep credentials outside prompts, logs and version control.

### Deliverables

- A runnable, installable responsive web app; a deterministic demo and a local integration environment.
- Shared UI, typed domain models, database migrations, versioned API contracts, working business workflows and tests.
- Infrastructure-as-code for a proposed hybrid Cloudflare/AWS deployment, not automatically applied.
- Seed dataset, environment template, README, architecture and API documentation, security/threat model, analytics dictionary, runbooks, rollout and rollback instructions.
- A final build report with implemented/deferred features, reproducible test commands and results, screenshots of key screens, known limitations and an exact list of remaining deployment prerequisites.

---

## 1. Product mission and business context

Newmarket ONE is a proposed digital operations workspace for Mall at Newmarket in Alberton, Gauteng, South Africa. It connects centre management, store managers, marketing, facilities, contractors, security and authorised executives. Instead of relying on disconnected calls, messages, spreadsheets and email chains, users should have a shared record of requests, submissions, approvals, communications and responsibilities.

The application is an operational coordination layer. It is **not** a replacement for existing property accounting, legally authoritative lease records, security systems, emergency procedures, or payment infrastructure. Existing software (including possible MRI usage), interfaces, contractual obligations, exact tenancy, floor plan, data ownership and internal processes remain unverified. Never infer that Newmarket has no internal tools. Treat the centre name and local context as the proposal's target, not a signed deployment.

The product is built as a configurable multi-property foundation, Carter Retail OS, with Newmarket ONE as the first branded configuration. A new property should be onboarded without forking the codebase. Property groups may manage multiple malls, but access must be explicitly granted and isolated.

### Business outcomes

| Stakeholder | Problem the platform addresses | Desired outcome |
|---|---|---|
| Centre management | Fragmented visibility of stores, tasks and approvals | One reliable operational picture, ownership and follow-up |
| Store managers | Unclear request channels and repeated follow-ups | Fast mobile submissions and visible status |
| Marketing | Chasing offers, artwork and responses | Coordinated campaigns with review and publication controls |
| Facilities | Disconnected maintenance history and contractor updates | Prioritised work orders, accountability and verified closure |
| Exhibitions | Booking clashes and inconsistent application information | One availability calendar and controlled approval workflow |
| Finance | Missing, late or inconsistent sales returns | Accurate, confidential and reconciled submissions |
| Executives | Manual consolidation of reports | Comparable and permission-aware management intelligence |

### Partnership and governance

Kabelo leads product architecture, engineering, releases and technical support; Sihle leads proposed commercial discovery, marketing workflow validation, retailer engagement and onboarding. Together they shape the roadmap. The mall-appointed sponsor approves scope, budget, operating policies, data use and acceptance. Neither partner receives blanket access to private mall records by virtue of being a founder. IP ownership, licence terms, revenue sharing, expenses, support commitments and conflicts of interest require separate written agreements. Do not hardcode either partner as a production superuser or imply a signed partnership or procurement award.

## 2. Release strategy and non-goals

| Release | Scope | Gate |
|---|---|---|
| R0 — Experience Prototype | All core UI experiences; synthetic data; simulated role switching; working local workflows, map, charts, export, reminders preview | Demonstrate complete journeys and usability |
| R1 — Operational Pilot | Real invitation-only auth, scoped registry, notices, maintenance, secure files, campaign workflow, notifications, audit | Security, privacy, restore and stakeholder acceptance; authorised 5–10 store pilot |
| R2 — Commercial Expansion | Exhibition booking, compliance, approved sales returns, finance permissions, reconciled reporting, imports and exports | Process owner acceptance and verified source data |
| R3 — Portfolio & Intelligence | Multiple property groups, optional data lake, authorised integrations, aggregate reporting | Data governance and proven business demand |
| R4 — Optional advanced | AI assistant, 3D digital twin, shopper services, advanced utilities integrations | Separate approval, security review and proven business need |

The initial prototype should present credible flows for the full product vision while distinguishing simulated features from live functionality. Production MVP must prioritise R1, not implement every future capability at once. No native Android/iOS applications, real payments, automated lease accounting, live POS integrations, emergency dispatch, biometric access, facial recognition, shopper tracking or unrestricted AI in the MVP. No real retail logos or personal information in the demo unless authorised; use fictional brand names and a fictional floor plan explicitly labelled as illustrative.

## 3. Architecture decisions and provider boundaries

### 3.1 Default deployment topology

```mermaid
flowchart TB
  U[Desktop and mobile PWA] --> CF[Cloudflare Workers / static assets]
  U -->|OAuth PKCE| COG[AWS Cognito regional user pool]
  U -->|HTTPS access token; DNS-only API hostname| API[Regional API Gateway HTTP API]
  CF --> PUB[Approved public assets / optional R2]
  subgraph AWS[AWS Cape Town af-south-1 — proposed]
    API --> AUTH[JWT validation and application authorization]
    AUTH --> L[Lambda domain handlers]
    L --> DB[(Private RDS PostgreSQL)]
    L --> S3[(Private S3 quarantine and approved objects)]
    DB --> O[Transactional outbox]
    O --> Q[SQS and DLQ]
    SCH[EventBridge Scheduler] --> L
    Q --> J[Lambda background consumers]
    J --> SES[Approved transactional email]
    DB --> ETL[Controlled export — later]
    ETL --> LAKE[S3 curated Parquet / Glue Catalog — later]
    LAKE --> ATH[Athena workgroups — later]
  end
  U -->|Scoped short-lived upload URL| S3
```

- Cloudflare delivers the app shell, immutable public assets, DNS/TLS and edge protections on proxied hosts. Keep private business data out of edge caches, Worker logs, R2, KV, D1 and service-worker storage by default.
- Use a regional AWS API hostname configured DNS-only for confidential business traffic. The browser communicates directly with the API; do not proxy private requests through Workers by default. This means Cloudflare WAF does not protect the DNS-only API; apply independent API authorization, throttling, resource-level quotas and monitored abuse protections. Evaluate AWS WAF-supported topology if needed (do not assume direct HTTP API integration). If the client requires a different topology, create an ADR, threat model and data transfer assessment.
- Proposed primary AWS region `af-south-1`. Verify exact service and feature support, instance availability, quotas, data processing routes, sending identities and account eligibility before deployment. If a required feature is unavailable, document an approved regional alternative rather than silently moving records abroad.
- Use RDS PostgreSQL for authoritative relational business data. Use AWS S3 for private attachments. Do not introduce a second source of truth in Cloudflare or duplicate operational records in a data lake. Use RDS Proxy only if region, workload, connection profile and cost justify it; otherwise bounded pools and reserved Lambda concurrency.
- Use Lambda on-demand event handlers behind an HTTP API, separate scheduled and queue consumers, SQS dead-letter queues and EventBridge Scheduler. Prefer a modular monolith and a few bounded handler packages to dozens of microservices. Avoid EKS, always-on EC2 fleets and complex streaming platforms until justified.
- Prototype frontend selection: prefer Next.js App Router + TypeScript with a verified Cloudflare adapter. Spike current Cloudflare-recommended adapter(s), including vinext/OpenNext where supported, using actual build/runtime tests. If compatibility or complexity is unacceptable, use Vite + React static SPA hosted by Workers static assets and record the ADR; retain identical typed API contracts. Do not depend on Node-only APIs in edge code or Next server actions for confidential business logic.

### 3.2 Stack and decisions

| Concern | Default choice |
|---|---|
| Language/runtime | Strict TypeScript; supported Node LTS for backend; pinned package versions |
| UI | React; Next.js or approved Vite fallback; Tailwind; accessible shadcn/ui primitives |
| Motion | Framer Motion/Motion, subtle transform/opacity; reduced-motion support |
| State | TanStack Query for remote state; React state or small scoped store for UI state |
| Forms | React Hook Form + Zod; server validation authoritative |
| Charts/maps | Recharts or accessible SVG charts; SVG unit map; table equivalents |
| Database | PostgreSQL + Drizzle ORM; SQL migrations, non-owner app role |
| Identity | Amazon Cognito OAuth authorization code + PKCE, invitation-only |
| API | REST `/v1`, OpenAPI and typed client; Lambda event handlers |
| Async | PostgreSQL outbox, SQS, Scheduler, SES (regional verification required) |
| Infrastructure | AWS CDK TypeScript, Cloudflare Wrangler configuration |
| Tests | Vitest, Playwright, real local PostgreSQL integration tests, contract tests |
| CI | GitHub Actions; AWS OIDC; protected environments and scoped Cloudflare token |
| Analytics | SQL read models initially; optional S3/Glue/Athena later |

Write ADRs for cloud boundary, frontend adapter, authentication/session management, database choice, isolation approach, file scanning, notifications, analytics and backup strategy. Pin versions in the lockfile; do not invent version numbers or compatibility dates. Keep Cloudflare compatibility date fixed and deliberately updated after tests.

## 4. Repository and local developer experience

```text
carter-retail-os/
  apps/
    portal/                   # routes, shells, PWA, mock/live client adapter
    api/                      # Lambda entrypoints, HTTP adapters, middleware
    jobs/                     # outbox relay, queue consumers, scheduled tasks
  packages/
    domain/                   # aggregates, workflows, roles and policies
    contracts/                # Zod, OpenAPI, event schemas, typed client
    db/                       # schema, migrations, scoped repositories, seeds
    ui/                       # tokens, components, icons, data displays, maps
    config/                   # environment validation and feature flags
    demo/                     # deterministic synthetic dataset and mock API
  infrastructure/
    aws-cdk/                  # network, data, identity, API, jobs, observability
    cloudflare/               # Wrangler, assets, caching, env documentation
  tests/                      # integration, contract, security, e2e fixtures
  docs/                       # ADRs, design, architecture, API, runbooks
  .github/workflows/
  .env.example
  docker-compose.yml          # local Postgres and optional local mail capture
  README.md
  pnpm-workspace.yaml
```

Set up root scripts with equivalent commands if existing conventions differ: `pnpm dev`, `pnpm dev:demo`, `pnpm dev:api`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm build`, `pnpm infra:synth`, `pnpm preview:cloudflare`. Document exact commands that actually work. Local Postgres via Docker Compose, with isolated test DB and non-production seed scripts. Local mail sink or no-op capture adapter; never send external mail in demo or tests.

Use explicit execution modes: `demo` (synthetic data, no external auth, no real notification delivery); `local` (real local API and DB, clearly marked local identity adapter); `staging` (isolated cloud services and approved synthetic fixtures); `production` (real provider auth, no demo role switch, fail-closed configuration). Production builds must reject demo identity or mock data adapters. Do not use a client-side flag as the sole security boundary. Separate stage/production accounts or approved boundaries; separate DBs, pools, buckets, keys, DNS, queue and CI identities. Use `.env.example` placeholders only.

Example environment names (adapt to framework conventions): `APP_ENV`, `PUBLIC_APP_URL`, `PUBLIC_API_BASE_URL`, `PUBLIC_AUTH_ISSUER`, `PUBLIC_AUTH_CLIENT_ID`, `AWS_REGION`, `DB_SECRET_ARN`, `PRIVATE_UPLOAD_BUCKET`, `PRIVATE_APPROVED_BUCKET`, `OUTBOX_QUEUE_URL`, `EMAIL_FROM`, `ALLOWED_ORIGINS`, `FEATURE_ANALYTICS_LAKE`. Public variables may contain only public configuration. Secrets belong in local untracked environment files or approved secret managers. Validate required settings at boot and fail closed.

---

## 5. Premium user experience and design system

### 5.1 Creative direction

Make the product look like a high-end commercial property operating system: polished, calm, precise, highly usable. Use a contemporary editorial dashboard aesthetic, premium navy/slate architecture, warm champagne-gold accents, crisp typography, subtle depth and exceptional information hierarchy. Avoid generic admin templates, cheap gradients, visual clutter, excessive glass blur, huge decorative headers, unnecessary animations and dense microtext. Use whitespace and strong contrast. Gold is a brand accent, not the only carrier of status. Create original text-based concept branding (NEWMARKET ONE, Connected Retail Intelligence; small “Powered by Carter Retail OS” where appropriate). Do not imply official mall endorsement; display “Concept demonstration” in demo mode.

### 5.2 Tokens

| Token | Light | Dark |
|---|---|---|
| Page | `#F5F7FA` | `#0B1421` |
| Surface | `#FFFFFF` | `#142336` |
| Elevated surface | `#EDF2F7` | `#1C3045` |
| Main text | `#14283C` | `#F2F5F8` |
| Secondary text | `#475569` | `#B8C7D8` |
| Brand navy | `#14283C` | `#182B40` |
| Gold accent | `#AD8551` | `#D7B78A` |
| Success | `#197553` | `#79D9AC` |
| Warning | `#99600B` | `#F5C475` |
| Danger | `#B53636` | `#F5A5A5` |
| Border | `#DCE4EC` | `#304359` |

Use CSS variables and semantic tokens; verify WCAG contrast in both modes and adjust accent text if needed. Space Grotesk or an equivalent for headings, Inter or equivalent for body, tabular numbers for KPI values. Self-host licensed fonts or use a system fallback. Body text 14–16px minimum where practical, form labels 14–15px, heading 24–36px, KPI 28–40px; no hardcoded desktop-only font sizes. Use 8px rhythm; cards 16–24px corners, drawers 20–28px, inputs 10–14px. Focus rings visible. Restrained shadows and translucent top bar only when useful.

### 5.3 Shell and navigation

- Desktop: collapsible left navigation (approx 248px expanded), sticky utility header, property selector, global authorised search, notifications, profile, breadcrumbs, page title and contextual action. Main content width adaptive, card grid 12 columns at wide widths, no horizontally clipped tables.
- Tablet: collapsible rail, responsive data tables/cards, touch-friendly controls.
- Mobile: bottom navigation for role's most frequent actions, accessible overflow menu, sticky primary action when appropriate, readable forms, camera-friendly attachment flow, tap targets at least 44px where practical. Respect safe-area insets. Do not hide important features solely on mobile.
- Keyboard search, filter chips, saved views, pagination and meaningful empty states. Real dialogs, drawers and confirmation for irreversible actions. Toast plus inline feedback; retry on failed requests; skeletons with reduced motion. Display timezone Africa/Johannesburg and locale en-ZA; ZAR currency; dates unambiguous. Avoid layout shift.
- Theme switching persists only non-sensitive preference. Respect OS reduced motion, accessible semantics, logical heading order, focus trapping/return, ARIA labels, form errors announced, chart data tables and color-independent status labels.

### 5.4 Navigation and route contract

Exact paths may adapt to framework but maintain deep links and role gates. Use `/p/:propertyId/...` to explicitly scope property routes. Validate every ID on server, never trust URL scope. Store users see own routes rather than centre-wide confidential dashboards.

| Path (illustrative) | Experience |
|---|---|
| `/` | Redirect to authorised workspace; demo landing with role entry |
| `/login`, `/auth/callback`, `/invite`, `/access-denied` | Auth entry and controlled onboarding |
| `/p/:id/overview` | Management command centre |
| `/p/:id/tenants`, `/p/:id/tenants/:occupancyId` | Directory and store profile |
| `/p/:id/map` | Interactive mall map and equivalent list |
| `/p/:id/operations`, `/p/:id/operations/:ticketId` | Maintenance and work orders |
| `/p/:id/campaigns`, `/p/:id/campaigns/:campaignId` | Marketing studio |
| `/p/:id/exhibitions`, `/p/:id/exhibitions/:bookingId` | Exhibition inventory and bookings |
| `/p/:id/notices`, `/p/:id/notices/:noticeId` | Announcements and acknowledgements |
| `/p/:id/reporting`, `/p/:id/reporting/:periodId` | Confidential reporting and reviews |
| `/p/:id/compliance`, `/p/:id/leasing` | Document expiries, lease references and milestones |
| `/p/:id/security` | Restricted incident/access requests; deferred in R1 unless approved |
| `/p/:id/utilities` | Future utilities reporting; clearly marked optional |
| `/p/:id/documents`, `/p/:id/analytics`, `/p/:id/settings` | Scoped library, intelligence, configuration |
| `/p/:id/store` and `/p/:id/store/*` | Own store workspace: tickets, notices, campaigns, reporting, docs |
| `/p/:id/contractor` and `/p/:id/contractor/*` | Assigned jobs, progress and evidence |
| `/portfolio` | Authorised cross-property aggregates and selector (R3) |
| `/account` | Profile, accessibility, notification preferences and sessions |

Build working navigation, not anchor links masquerading as pages. Protect direct navigation and API routes; show explicit 403/404 and a safe way back. Search must only index records accessible to current actor.

---

## 6. User roles, policies and workspaces

Use permissions expressed as capabilities plus scope, not a single role string. Users can hold multiple explicit memberships; check active membership and effective scope per request. Deny by default. Represent organization, property, occupancy and assigned-work scope independently. Role grants and sensitive exports require separate permissions. A property admin does not automatically have sales access.

| Role | Allowed | Explicitly disallowed by default |
|---|---|---|
| Platform operator | Infrastructure/configuration; approved support actions | Routine viewing of private business data; arbitrary impersonation |
| Organisation executive | Approved aggregates across assigned properties | Raw store turnover, unrelated orgs |
| Property admin | Own property directory, invite memberships, notices, settings | Self-grant sensitive finance roles, access other properties |
| Centre manager | Operational overview, approvals and scoped records | Cross-property data, unauthorised financial exports |
| Marketing lead/staff | Campaigns, asset review, invitations, exhibitions if granted | Raw turnover, restricted leases/security |
| Facilities lead/staff | Tickets, assignment, work orders, SLA policy | Unrelated finance and personal data |
| Contractor | Assigned work order, minimum store/location details, evidence | Other jobs/store records, approve own closure |
| Store manager | Own occupancy, submissions, notices, authorised documents | Other stores, property-wide private results, approve own returns |
| Store staff | Delegated limited actions within own store | Manage roles or confidential reporting without grant |
| Finance reviewer | Required sales returns and review, approved exports | Unrelated stores/properties beyond grant, unrestricted system admin |
| Leasing officer | Approved unit/lease references, milestones and docs | Post accounting entries, sign leases |
| Security officer | Restricted incidents, contractor access workflows | Raw finance, unrelated incidents and investigative records |
| Auditor | Approved read-only records and audit metadata | Mutations, credentials, arbitrary exports |

Create a capability matrix in `docs/PERMISSIONS.md` and implement policy functions such as `can(actor, action, resource)` and `requireScope(...)`. Production policies enforced in API/service/repository and reinforced via DB row-level security where appropriate. Demo role switch is a visible simulated actor selector, **only in demo mode**, and must not leak into live builds. Seed at least two properties and two stores with distinct membership grants to demonstrate negative access tests.

### Workspace home experiences

Management: actionable KPIs, overdue requests, required submissions, occupancy, approvals, upcoming events and recent activity. Each KPI drills into an authorised filtered list; no invented metrics in live mode. Retailer: “What needs my attention?”, submit maintenance, notices, campaigns, assigned deadlines, own submissions. Marketing: calendar, approval queue, campaign participation and creative library. Facilities: Kanban/list, priority and due-date filters, assign and verify. Contractor: today’s assigned jobs, status, evidence and notes. Executives: aggregates with data freshness, missing coverage and property filtering. Security: restricted work queue and clear instruction to use established emergency channels for urgent threats.

## 7. Product modules and functional requirements

For each module, implement UI, domain logic, validation, appropriate access policies, persistent demo state, audit where applicable, test coverage and clear loading/empty/error states. Only enable a production feature after approval and its release gate.

### M01 — Property command centre and intelligence overview (R0/R1)

- Show occupancy by unit count and by area separately; active stores; open tickets; overdue actions; notice acknowledgements; campaign participation; upcoming deadlines. Use actual derived seed data, never separate hardcoded totals. KPI cards display denominator, reporting period, as-of and trend only when comparable data exists.
- Build responsive line/bar/donut charts as appropriate, accessible tabular views, date range filters, property selector and drill-downs. If a store has not reported, show missing, not zero. Never expose financial charts to unauthorised roles.
- Quick actions: add unit/store (authorised), raise ticket, issue notice, create campaign, view approvals. Use an activity timeline with scoped audit-derived events (no confidential payloads).
- Acceptance: filter changes update every relevant chart/list consistently; clicking an open-request KPI opens matching records; empty/no-data states are distinct from zero. No fake live timestamps.

### M02 — Tenant directory and occupancy lifecycle (R0/R1)

Physical units are distinct from retailers and their time-bound occupancy records. Search/filter by category, unit, occupancy, floor/zone, active/inactive and approved status. Display cards/list with fictional logos/monograms, accessible badges, contact and quick actions. Store profile tabs: overview, team, requests, campaigns, notices, submissions (restricted), documents (restricted), history. No cross-store data leakage through counts or search.

- Authorised admins create unit, retailer, occupancy, manager invitation; check active dates, unique unit code within property, area, permitted store data. Edit with optimistic version check. Close occupancy and preserve history; revoke relevant memberships; do not delete historical tickets or sales.
- Support CSV dry-run import: map headers, validate each row, report duplicates/errors, preview changes; explicit confirm, scoped idempotent import and audit. Use synthetic fixtures for demo. Export allowed subset only, escape spreadsheet-formula injection and audit export.
- Acceptance: unit remains after occupancy changes; former store manager cannot access it; existing history remains bound to former occupancy; conflicting active occupancy is rejected.

### M03 — Interactive mall map (R0/R1)

Create an original fictional shopping centre SVG (roughly 24–36 visible units, anchors, walkway, entrance labels and exhibition zones) clearly marked “Illustrative plan — not the actual mall layout.” Do not use a publicly found image as the actual management plan without permission and verified mapping. Include `unit_id` mapping, list equivalent, pan/zoom/reset, focus/keyboard interaction, search and selection, side detail panel, accessible legend and zoom controls. Each layer queries scoped data: occupancy, maintenance, lease milestones, retail categories, exhibition availability; finance layer deferred and tightly restricted. Selection opens the same profile as directory. Unit colors derive from records; status text and icons work without color. Save map version, stable unit IDs and mapping validation. R3 may support authorised CAD/SVG import; 3D is optional R4, not an MVP dependency.

### M04 — Maintenance and contractor workflows (R0/R1)

User story: a restaurant manager notices a leaking pipe. They submit a fault, attach a photo, receive a ticket number. Facilities triages, sets priority and SLA, assigns a contractor. Contractor accepts and updates progress, submits completion evidence. Facilities verifies the repair; the retailer sees the resolution and can request reopening where policy allows.

State machine:

```mermaid
stateDiagram-v2
  [*] --> Submitted
  Submitted --> Triaged
  Triaged --> Assigned
  Assigned --> InProgress
  InProgress --> AwaitingVerification
  AwaitingVerification --> Closed
  AwaitingVerification --> InProgress: Rejected evidence
  Closed --> Reopened: Authorised review
  Reopened --> Triaged
  Submitted --> Cancelled: Authorised cancellation
  Triaged --> Cancelled: Reason required
```

Required fields: property, occupancy/unit or approved common-area location, category, title, description, reporter, timestamp, priority after triage, assigned team, due date, optional attachments. Work orders separate assignment and completion evidence from ticket. Set priority and SLA using approved configurable policy; show elapsed and due state; pause only with explicit reason if policy allows. Append events for transitions/comments, assignment and priority change. No automatic closure solely on contractor completion. Costs captured only if authorised, no payment initiation. Keep read-only history.

UI: sortable queue, Kanban with accessible alternative (not drag-only), filters, creation wizard, detail timeline, assignment modal, verification checklist and scoped contractor view. Demo alerts use in-app capture, not real messages. Emergency notice: urgent hazards must use the mall's established emergency procedures; this is not an emergency dispatch service.

Acceptance: create, assign, update, submit evidence, verify, reopen with role-appropriate actors; invalid transitions and cross-store reads fail; SLA and history update; concurrent version conflict offers refresh; retries do not create duplicate tickets.

### M05 — Tenant announcements and communications (R0/R1)

Create draft announcements, target all authorised stores or selected categories/occupancies, preview recipients, publish now or schedule; include permitted attachments. Persist recipient snapshot at publish, optional acknowledgement requirement, due date and read/ack status. Published notice is durable in-app; revision creates a version with policy-defined re-acknowledgement. Notification channels are supplementary, not proof of reading. Support a digest and preference categories while maintaining mandatory operational notices as client policy permits. Track delivery/bounce separately from acknowledgement. Urgent notices display appropriate fallback procedures; never pretend to replace emergency systems.

Acceptance: targeted recipient receives notice; unrelated store does not; duplicate acknowledgement harmless; published revision is traceable; role cannot view recipient details outside scope.

### M06 — Marketing campaign studio (R0/R1)

User story: marketing creates a festive campaign, chooses eligible stores, sets deadline and instructions, invites them, collects artwork/offers, requests revisions, approves, and publishes approved material to authorised channels. Marketing sees which stores have responded and what remains. Do not publish confidential draft material or automatically post to real social accounts.

- Campaign state: `draft → scheduled/open → review → ready → published → completed/archived` (allow cancellation with reason and permitted states). Invitation: `invited → accepted/declined → submitted` (record separate latest participation). Submission revisions: `draft → submitted → changes_requested → resubmitted → approved/rejected`; only approved revision is publishable. Deadline exceptions require permission and reason.
- Fields: name, objectives, dates, timezone, eligibility, channels, offer terms, assets and consent/rights confirmation, internal reviewer, published references. Use approved public artwork only in public R2/CDN. Private draft uploads remain S3.
- UI: campaign calendar, detail with participation breakdown, invitation preview, submission inbox, side-by-side revision/asset review, approval history and publish preview. Add mock publication/export in demo; label “simulation”. Support bulk reminder preview and capture, no external sends.
- Acceptance: eligible store can submit, ineligible store denied; approval locks referenced revision; changed asset requires new approval; missing invitations/declines clearly separate; publishing cannot use unapproved asset; participation formula matches invitation snapshot.

### M07 — Exhibition and promotional space booking (R0/R2)

User story: exhibitions manager views available spaces, receives exhibitor enquiry, checks requirements, holds a slot, records quotation/status, approves or rejects, and confirms the booking. External self-service form optional, with verified server-side Turnstile, minimal collection and privacy notice; no payments in MVP.

- Entities: exhibition spaces with map ID, dimensions, capacity, permitted uses, price reference; applicant (minimum necessary contacts); booking with start/end (half-open intervals), requested activities, documents, reviewer, status, quote reference, manual payment-status reference only. States `requested → provisional_hold → approved → confirmed → completed` plus `rejected/cancelled/expired`. Approved/confirmed or unexpired holds block overlap; expiry worker releases hold. Enforce booking concurrency transactionally (locking or PostgreSQL exclusion constraints), not just calendar UI.
- UI: daily/weekly/monthly calendar and list, space picker, availability/hold timer, application wizard, approval and confirmation, map view. Separate maintenance closure/blackout dates. Show ZAR estimate only if configured; no invented commercial rates in live mode.
- Acceptance: concurrent competing bookings cannot both confirm; rejected/expired hold releases space; all transitions logged; applicant cannot see another booking's private details.

### M08 — Turnover reporting and finance review (R0/R2)

User story: finance opens a monthly reporting period for stores contractually required to report; the system snapshots expected submissions; store managers submit approved figures in ZAR; finance reviews, requests corrections, approves a version and updates authorised aggregate reporting. Missing returns remain missing, never zero. Sales data is commercially confidential.

- Reporting period includes local month, start/end, deadline, eligible occupancy snapshot and obligation basis. States `draft/open/closed/reopened`. Return revisions: `draft/submitted/changes_requested/resubmitted/approved/rejected`; store submits own; finance reviews and cannot silently edit reported values. Reapproval required after correction. Use integer cents or numeric fixed precision, non-negative unless approved accounting rule, currency ZAR, explicit VAT basis/source per agreed definition. Duplicate submission retry idempotent; single current approved version per occupancy/period. Persist audit actor and reason; secure exports limited to permission.
- UI: completion dashboard, own-store form, input validation, review queue, version comparison, exception list, filtered approved reports, export with confirmation. Show reporting period coverage and data freshness. Avoid cross-store ranking visible to tenants. Suppress small groups in aggregates under approved disclosure policy.
- Acceptance: expected denominator stable; missing and zero distinct; corrections preserve previous revision; store cannot approve own return or view peer; totals match approved records exactly; negative authorization tests include exports.

### M09 — Leasing reference and compliance (R0/R2)

Maintain unit availability, occupancy history, lease reference ID and approved milestone dates, fit-out requests and compliance certificates. Do not replace the legal lease system; document system of record and approved import/export mapping. Lease files restricted by explicit permission. Track certificate type, owner, effective date, expiry, status, reviewer and approved versions. Configure reminders (e.g. 30/14/7 days as demo policy) and review queue. Documents can be submitted and rejected with reasons, renewed without erasing history. File previews use authorised downloads. Acceptance: expiry computed in local business date, duplicates prevented, reminders deduplicated, revoked users cannot retrieve documents, leasing and finance permissions separate.

### M10 — Security and incidents (R0 simulated / R2+ restricted)

Track routine incident reports and contractor access requests with severity, assigned security role, timestamps, approved evidence, restricted notes and closure. Minimise personal data, especially sensitive details; do not collect unnecessary IDs, surveillance feeds or biometrics. Provide escalation instructions to use official emergency channels for active threats. Do not implement physical door control, emergency dispatch or automatic safety decisions. Maintain access logging, restricted exports and retention rules; separate security data from general activity feed. In demo use harmless fictional scenarios. Production enable only with client security policy and approved access matrix.

### M11 — Documents and media (R0/R1)

Scoped library with file category, owner, associated record, version, size, type, processing state and permitted role visibility. File lifecycle `pending_upload → quarantined → clean/rejected → archived`; signed URLs short-lived; no public bucket access. Upload from camera/file picker with progress, cancel/retry and explicit size/type guidance. Authorize before issuing upload, inspect object after completion and scan using approved service; no downloads until clean. Limit attachments (demo default 10 MB per file; configurable after validation), reject SVG/HTML/scripts and unsafe archives unless specifically reviewed; safe handling for PDFs/images. No sensitive files in browser persistence or logs. See section 11.

### M12 — Sustainability, utilities and AI intelligence (R0 concept / R4)

Optional future readings, electricity/water consumption and outages with source, meter, interval, coverage and quality metadata. No direct control of equipment. AI assistant may summarise approved operational records, draft notices, classify requests and explain metrics; only tool-mediated permission-aware access with redacted inputs, no raw database credentials. Never autonomously approve leases, pay, grant access, publish promotions or make safety-critical decisions. Show evidence/source records, model limitations and human review. Treat uploaded content as untrusted input; prevent prompt injection and cross-tenant retrieval. Provider selection (Bedrock or other approved service), data transfer, regional feature support, model cost and evaluation require separate approval. Demo may show explicitly scripted example response; do not present it as live AI.

## 8. Demonstration dataset and experience

Seed deterministic, wholly fictional data with a fixed scenario clock that can be advanced using demo-only controls. Do not conflate a demo clock with production time. Use at least two fictional properties (one branded Newmarket ONE, another isolated test property), around 66 example units/stores for the flagship concept, multiple retail categories, vacant units, common areas, 5–8 exhibition spaces, multiple users per department and a history of 6–12 reporting months. Provide synthetic active, ended and future occupancies, a mixture of ticket priorities/states, open/closed reporting periods, draft/published notices, campaigns and revisions. Use invented personal names, reserved `example.com` addresses, fictional brands, no live phone numbers or real records. Actual mall unit count and occupancy are not established by the seed.

Seeded records must be internally consistent: actual dashboard counts are queried from seed entities, approved turnover reconciles to category totals, notification states match recipient records, booking overlaps are invalid, timestamps follow workflow order. Use a fixed PRNG seed only for synthetic generation, never for security. Include useful scenarios: overdue maintenance, pending approval, vacant unit, expired certificate, invited retailer with missing submission, zero sales return distinct from missing, and a competing booking conflict.

R0 must persist demo changes between refreshes using a versioned local IndexedDB or localStorage adapter **containing fictional data only**. Provide reset-demo confirmation and export of synthetic demo data. Do not present browser persistence as production storage. Simulate role identities with a conspicuous demo-only selector, shared state across roles, and authorization rules as close as possible to production. No network calls to actual tenants, payment services, cloud resources or social accounts. Provide a short guided demo walkthrough and skip option. Buttons must act on state, not just display alerts. Make charts and map update following changes.

### Showcase journey for Kabelo and Sihle

1. Enter the management dashboard; review actionable KPIs, overdue work and upcoming campaigns.
2. Open the map, switch layers, select a unit, inspect its tenant profile and history.
3. Switch to a fictional store manager; create a maintenance request with a safe synthetic attachment, receive confirmation.
4. Switch to facilities; triage and assign the ticket. Switch to contractor; accept, update, submit proof. Return to facilities; verify and close. Confirm KPI and history changed.
5. Switch to marketing; create a campaign and invite eligible retailers. Switch to store manager; submit an offer. Return to marketing; request changes, approve a new revision and simulate publication. Inspect participation.
6. Book a fictional exhibition space and demonstrate that another booking cannot overlap.
7. Submit a monthly turnover return; switch to finance reviewer; approve and check reconciled aggregates; verify unauthorised users cannot see raw sales.
8. Show tenant notice acknowledgement, compliance renewal reminder and a sample export. Switch to mobile viewport; ensure every critical workflow remains usable.

---

## 9. Relational database specification

Use UUID primary keys, UTC `timestamptz`, explicit local business dates where required, integer minor currency units (bigint serialized as string in JSON) or fixed precision numeric, explicit ZAR currency. Do not use floating point for money. Add `created_at`, `updated_at`, relevant creator/actor IDs, optimistic `version` for editable records and archival/status fields. Use foreign keys, check constraints, indexes and transactional invariants. Preserve historical records instead of hard deleting business history; approved retention/deletion policy may require controlled purge or pseudonymisation. Avoid global unique IDs as the only scope guard; composite scope relationships must prevent a record from linking to a different organisation/property.

### Required entities and key relationships

| Entity | Essential fields / constraints |
|---|---|
| `organisations` | id, name, slug, settings, status |
| `properties` | organisation_id, slug, name, timezone, currency, brand_config, status; unique org/slug |
| `units` | org/property, unit_code, zone, area_sqm, unit_type, map_shape_id, status; unique property/unit_code; area positive |
| `retailers` | org, legal/display name, category, approved contact info, external_ref; do not assume cross-org sharing |
| `occupancies` | org/property/unit/retailer, active_from/to, trading_status, reporting obligations, external_ref; prohibit conflicting occupancy intervals by agreed policy |
| `users` | id, unique identity subject + issuer, display name, approved email, account status |
| `memberships` | user, org, optional property/occupancy scope, role, valid dates, active flag; scope consistency and unique active grants |
| `role_permissions` | role, capability, scope type, approved policy version; prevent privilege self-grant |
| `invitations` | scope, intended identity/email, role, expiry, single-use token hash, inviter, status |
| `tickets` | scoped occupancy/unit/common-area, title, category, reporter, priority, state, SLA due_at, version |
| `work_orders` | ticket, assigned contractor/team, acceptance, start/completion, evidence, approved cost reference |
| `ticket_events` | ticket, actor, from/to status, reason, occurred_at, correlation_id; append-only |
| `contractors` | org/property, company, approved contact, status, authorised assignments |
| `announcements` | scope, version, audience rules, publish time, acknowledgement flag/deadline, status |
| `announcement_recipients` | announcement/version, occupancy/user as agreed, delivery/read/ack timestamps; unique recipient/version |
| `campaigns` | property, name, dates, eligibility, channels, state, rules |
| `campaign_invitations` | campaign, occupancy, response state, invited_at; unique campaign/occupancy |
| `campaign_submissions` / `submission_revisions` | invitation, version, offer, assets, review status, reviewer; approved revision pointer |
| `exhibition_spaces` | property, map shape, size, restrictions, price reference, active flag |
| `exhibition_bookings` | space, interval, applicant ref, status, hold_until, version; no conflicting active booking intervals |
| `space_blackouts` | space/property, interval, reason, active flag |
| `reporting_periods` | property, period_month, deadline, state; unique property/month |
| `expected_returns` | reporting period, occupancy, obligation snapshot; unique period/occupancy |
| `sales_returns` / `sales_return_versions` | expectation, revision, amount_minor, currency, VAT basis, status, reviewer, reason; unique version and one current approved version |
| `lease_refs` | occupancy, authoritative system, external ID, approved milestone dates, status |
| `compliance_requirements` / `certificates` | scope, document type, dates, version, review state, owner |
| `incident_reports` | restricted scope, severity, status, assigned security role, minimum necessary content; separate permission boundary |
| `documents` / `document_versions` | associated scoped entity, opaque object key, checksum, expected/actual size/type, scan status, version, uploader |
| `map_versions` / `map_shapes` | property, plan version, approved source, shape ID, linked unit/space, geometry, active flag |
| `notifications` | recipient, channel, template/version, state, dedupe key, attempt, timestamp |
| `outbox_events` | event_id, type, schema_version, scoped IDs, payload, available_at, attempt, claimed_until, published_at |
| `processed_events` | consumer_name, event_id, result state; unique consumer/event_id |
| `audit_events` | actor, scope, action, resource type/id, safe change summary, correlation ID, timestamp; append-only |
| `idempotency_keys` | scoped actor, operation, key, request hash, response reference, expiry; unique scope/actor/op/key |

Database migrations must be repeatable and reviewed; use a dedicated migration owner, not the runtime role. Add indexes on `(organisation_id, property_id, status)`, foreign keys and frequently filtered date fields as demonstrated by query plans. Use cursor pagination with a stable tie-breaker. Keep scope IDs consistent using composite foreign keys, checks, and transactional validation. Test concurrency for booking, occupancy and approved revision uniqueness; use `tstzrange`/exclusion constraints where appropriate, or transaction locking with tests (availability and migrations permitting). Do not rely on “check then insert” without locking/constraints.

### Isolation pattern

Use explicit scoped repository methods, e.g. `listTickets(actorScope, filters)` and `getTicketForActor(actor, id)`. Establish organization/property/occupancy and assignment access from authenticated identity plus current database memberships. Use non-owner application DB role with no `BYPASSRLS`; evaluate `FORCE ROW LEVEL SECURITY` and policies where appropriate. Set request context transaction-locally with parameterised `set_config` or an equivalent safe mechanism; ensure it resets after commit/rollback and test across pooled connections. No untrusted SQL, no tenant IDs from browser used without membership check. Migrations and operational jobs use separate narrowly scoped roles. Tests must run against real PostgreSQL, not only mocks or SQLite. Where RLS is deferred for a feature, document the risk and enforce scoped queries and negative tests before enabling it.

---

## 10. Backend API and domain contracts

Use versioned `/v1` JSON API, OpenAPI specification and shared Zod contracts. UI calls typed client, demo adapter implements same interface, local/production adapters call real API. HTTP handlers: parse/validate → authenticate → resolve scope → authorize resource/action → execute domain service transaction → audit/outbox → serialize safe response. Use parameterised SQL. Do not let a generic repository bypass policy. Avoid leaking object existence; return consistent 404/403 policy. Server generates UUIDs and timestamps. Use ISO 8601 UTC output and local presentation.

### Representative endpoints (complete contracts for implemented modules)

| Method/path | Purpose and constraints |
|---|---|
| `GET /v1/me` | Identity, active memberships and safe capabilities; never raw tokens |
| `GET /v1/properties` | Only authorised properties |
| `GET /v1/properties/{p}/overview` | Scoped KPIs, range, freshness and coverage |
| `GET/POST /v1/properties/{p}/units` | Scoped list/create, category and occupancy filters |
| `GET/POST /v1/properties/{p}/occupancies` | List/create; validate unit and retailer in scope |
| `GET/PATCH /v1/occupancies/{id}` | Resource details/update with version check |
| `POST /v1/occupancies/{id}/close` | Close occupancy and revoke related access transactionally |
| `POST /v1/properties/{p}/invitations` | Approved scoped grant, audit, expiry |
| `POST /v1/invitations/{id}/accept` | Verify intended identity and single-use invite |
| `GET /v1/properties/{p}/map?layer=...` | Approved shapes and scoped layer values |
| `GET /v1/properties/{p}/tickets` | Search/filter/paginate authorised tickets |
| `POST /v1/occupancies/{id}/tickets` | Create with idempotency key and audit/outbox |
| `GET /v1/tickets/{id}` | Scoped ticket + allowed history |
| `POST /v1/tickets/{id}/transitions` | Expected version, target state, reason/evidence |
| `POST /v1/tickets/{id}/assignments` | Authorised work order assignment |
| `POST /v1/tickets/{id}/comments` | Scoped comment, restricted note rules |
| `GET/POST /v1/properties/{p}/announcements` | Scoped notices or authorised draft create |
| `POST /v1/announcements/{id}/publish` | Snapshot audience, version, schedule |
| `POST /v1/announcements/{id}/acknowledge` | Recipient/version uniqueness |
| `GET/POST /v1/properties/{p}/campaigns` | Scoped list/create |
| `POST /v1/campaigns/{id}/invitations` | Resolve eligible recipients, dedupe |
| `POST /v1/campaigns/{id}/submissions` | Eligibility, revision, assets, deadline |
| `POST /v1/submissions/{id}/reviews` | Approve/reject/request changes; expected version |
| `POST /v1/campaigns/{id}/publish` | Approved revisions only; authorised channel |
| `GET /v1/properties/{p}/spaces` | Availability and filters |
| `POST /v1/spaces/{id}/bookings` | Validate interval; lock and prevent overlap |
| `POST /v1/bookings/{id}/transitions` | Permitted states, expiry and version |
| `GET/POST /v1/properties/{p}/reporting-periods` | Finance scoped or store's own requirements |
| `POST /v1/reporting-periods/{id}/returns` | Own eligible occupancy; money/period validation |
| `POST /v1/sales-returns/{id}/reviews` | Finance review and approved revision |
| `GET /v1/properties/{p}/reports/operations` | Approved KPI aggregates; as-of/coverage |
| `GET /v1/properties/{p}/reports/finance` | Finance/aggregate policy; minimum group rules |
| `POST /v1/uploads/authorize` | Allocate scoped object; constraints, short signed URL |
| `POST /v1/uploads/{id}/complete` | Verify uploaded object; queue scanning |
| `GET /v1/documents/{id}/download` | Scope and scan check; short authorised URL |
| `GET /v1/properties/{p}/compliance` | Authorised requirements and expiry records |
| `POST /v1/exports` | Approved export request, scoped data, audit, expiring result |
| `GET /v1/notifications` | Current actor's notifications only |
| `POST /v1/notifications/{id}/read` | Current actor only |
| `GET /v1/health` | Minimal health response; no private metadata |

Use PATCH with validated explicit fields, not arbitrary JSON merge. For multi-scope actors, route scope checked against current membership. Use state transition endpoints for workflow actions to preserve invariants. Return `201` on creation, `202` for queued work, `200/204` as appropriate. Error envelope: `{ "error": { "code": "VERSION_CONFLICT", "message": "This record changed. Refresh and try again.", "requestId": "...", "fields": {} } }`. Map unauthenticated 401, denied 403/consistent 404, invalid state/version/idempotency conflict 409, validation 422, throttle 429, safe 500. Never return stack trace, SQL, IAM details or raw provider error to client.

Example ticket creation (illustrative contract):

```http
POST /v1/occupancies/00000000-0000-4000-8000-000000000001/tickets
Authorization: Bearer <access-token>
Idempotency-Key: <random-uuid>
Content-Type: application/json

{
  "title": "Leaking pipe behind service counter",
  "description": "Water pooling near the sink. Please arrange an inspection.",
  "category": "PLUMBING",
  "attachmentIds": []
}
```

Idempotency keys must be scoped to actor and operation, with request hash and expiry. Same key + same body replays safe result; same key + different body returns 409. Store key and mutation atomically. Require expected version on conflicting writes (ETag/If-Match or explicit version), return actionable conflict. Do not retry unsafe mutations without key. Validate JSON sizes, page sizes, filters and search input. Use CORS exact origins, no wildcard credentials, no untrusted origin reflection. Rate-limit high-risk endpoints, log safe request IDs and action metadata.

## 11. Identity, security, storage and POPIA

### 11.1 Authentication and session model

Use Cognito managed login, invitation-only sign-up, public OAuth client without embedded secret, authorization code + PKCE, state and nonce validation via maintained libraries. Validate issuer, signature, expiry, access-token type, client binding/audience as appropriate and scopes. API Gateway JWT authorizer is only the first layer; application verifies current membership and role policy per sensitive request. Do not authorize with ID tokens. Require MFA for privileged roles; define approved recovery policy. Do not store access/refresh tokens in localStorage/IndexedDB. Prefer in-memory short-lived sessions for initial implementation; if persistent sessions required, design regional BFF with HttpOnly/Secure cookies, CSRF/origin controls and explicit cross-origin/cookie topology; review browser compatibility. Remove session data and cached queries at sign-out or scope switch. Implement immediate membership revocation independent of token expiry. Audit role changes. Never implement production login as hardcoded credentials or bypass.

### 11.2 Data and upload safety

Classify data: public approved assets; internal operational records; confidential sales/leases; restricted security/identity records. Keep private records in proposed regional AWS storage; explicitly review provider logs, email, CDN, authentication, support and backup paths. POPIA Section 72 and contractual residency/processing requirements must be reviewed by designated client leads; no claim of guaranteed local-only processing or automatic compliance.

Upload sequence: (1) request authorization with associated scoped record, claimed type/size; (2) backend validates actor, creates pending document and opaque key; (3) short presigned S3 POST with content-length/type policy where suitable, or signed PUT with post-upload checks; (4) verify object metadata, size, expected checksum when applicable and content signature; (5) quarantine and scan using approved scanner supported in region; (6) only clean file released to private approved bucket/prefix; (7) generate short-lived authorised GET URL after rechecking access. Restrict bucket policies, public access blocks, encryption, versioning and lifecycle. Upload names are display metadata, never storage path; avoid executable content; treat attachments as untrusted. Scan failure blocks download, shows safe pending/error state, and alerts authorised operator. No public file ACLs. Prevent object overwrite and token replay where feasible; document expiry/revocation limits of signed URLs. Never log signed URLs or embed them in emails.

### 11.3 Threat model checklist

- Cross-store/property IDOR: scope authorization, RLS where appropriate, negative tests for list/detail/update/search/export/files and aggregate side channels.
- Privilege escalation: invitation validation, grantable role allowlist, separate finance permissions, no self-approval, current membership check, audit and reviews.
- XSS/CSRF: escape text, sanitize permitted rich content, no untrusted HTML/SVG, CSP, safe URL validation, state/nonce/PKCE, CSRF control if cookies.
- Abuse: API quotas and throttles, input limits, Turnstile server verification only on public intake, replay prevention, lockout/recovery policy.
- Secrets: AWS Secrets Manager/KMS; scoped IAM, no static AWS keys in GitHub or browser; rotate, redact logs, least privilege per Lambda and environment.
- Storage: encryption in transit/at rest, private DB subnets, restricted SG, secure object lifecycle, backup encryption, restore drill.
- Supply chain: pinned lockfile, dependency and secret scanning, CI review, IaC diff, least-privilege build identity, no production data in tests.
- Governance: data inventory, processing purpose, retention/erasure, client-approved data processing agreement, subprocessors, incident contacts, audit access and exports; test deletion/retention jobs in staging.

Create `docs/THREAT_MODEL.md`, `docs/DATA_FLOW.md`, `docs/PERMISSIONS.md`, `docs/PRIVACY_CHECKLIST.md`. Include scope and trust boundaries, risk owners and sign-off status. Application audit records business actions independently of CloudTrail infrastructure logs. Keep logs append-only for runtime role where possible; avoid unnecessary personal content, raw sales and tokens. Review retention and access; never promise immutable/tamper-proof logs without configured mechanisms and validation.

## 12. Automation and reliable events

Use transactional outbox for state changes that trigger notifications or reporting refresh. Write domain state, audit event and outbox event in same PostgreSQL transaction. Scheduler invokes relay; claim rows with bounded leases and `FOR UPDATE SKIP LOCKED` or equivalent, publish to SQS, mark after acknowledgment. A crash after publish may duplicate messages: consumers dedupe by `consumer_name/event_id`, use unique effect keys and acknowledge only after transaction succeeds. Email external side effects cannot be guaranteed exactly once; use provider controls if available and record delivery state, avoid unsafe blind retries after ambiguous outcomes. SQS visibility timeout, batch behavior, max receive count, DLQ, retention and concurrency sized by tests. Controlled replay and alerting; no unbounded infinite retries.

Example event envelope:

```json
{
  "event_id": "00000000-0000-4000-8000-000000000001",
  "schema_version": 1,
  "event_type": "maintenance.ticket.assigned",
  "occurred_at": "2026-11-26T10:00:00Z",
  "organisation_id": "00000000-0000-4000-8000-000000000002",
  "property_id": "00000000-0000-4000-8000-000000000003",
  "entity_id": "00000000-0000-4000-8000-000000000004",
  "correlation_id": "00000000-0000-4000-8000-000000000005"
}
```

Keep events minimal; consumers fetch scoped source records. Define schemas and version migration, handle unknown events safely. No raw turnover, secrets or document URLs in messages. Events: `occupancy.created/closed`, `maintenance.ticket.created/assigned/status_changed/closed`, `notice.published/acknowledged`, `campaign.invited/submitted/reviewed/published`, `exhibition.booking.approved/cancelled`, `reporting.period.opened/return.submitted/return.approved`, `compliance.document.expiring`, `document.scan_completed`. Use separate job policy for sensitive domains.

| Trigger | Action | Dedupe / fallback |
|---|---|---|
| Ticket creation/assignment | In-app notification, optional email to assigned role | Event+recipient+channel; durable in-app record |
| SLA approaching/exceeded | Alert assigned department, escalate by policy | Ticket+threshold+policy version; stop when resolved |
| Campaign deadline | Remind incomplete eligible invitations | Campaign+invitation+threshold; exclude declined/exempt per policy |
| Reporting period opens | Snapshot obligations, create expectations, notify | Period+occupancy; repeat-safe |
| Reporting overdue | Reminder to outstanding required stores | Period+store+threshold; distinguish rejected/revision states |
| Certificate expiry | Reminder to owner/reviewer | Certificate version+threshold |
| Hold expiry | Release exhibition hold | Booking+hold version; transaction and state check |
| Booking confirmed | In-app/email confirmation after commit | Booking+transition+recipient |
| Weekly summary | Scoped report snapshot, optional email link | Property+week+report version; no sensitive data in email |

Default Africa/Johannesburg display and policy deadlines; store UTC, calculate local business dates deliberately. Use Scheduler where supported; check permissions, timezones, retries and quotas. SES approved verified domain/identities, SPF/DKIM/DMARC and production access as needed; handle bounces/complaints, preference policy and failure. No live external messages until approval. Demo/local use captured notifications. WhatsApp Business and push optional future consent/approved integrations; no unofficial automation.

---

## 13. Analytics and AWS data architecture

### 13.1 Operational reporting first

Use PostgreSQL scoped SQL queries or reviewed views/materialized read models. Keep transaction database authoritative. Use appropriate indexes, date filters and query timeouts. Reporting responses include period, currency, source, as-of timestamp, coverage, definition version and missing-data notes. Compare equivalent periods; avoid treating incomplete submissions as total centre turnover. Do not infer footfall from web visits. Raw exports require explicit permission, audited reason and expiration. Aggregate-only viewers cannot drill to individual stores without separate grant.

| KPI | Definition / guardrails |
|---|---|
| Unit occupancy rate | occupied rentable units / eligible rentable units × 100; exclude common areas/closed inventory per approved rule |
| Area occupancy rate | occupied rentable area / eligible rentable area × 100; different from unit count |
| Active stores | distinct current occupancies satisfying approved trading definition |
| Open maintenance | tickets not in terminal states; filter period/status transparently |
| Median acknowledgement | median of first triage/ack timestamp minus created timestamp for eligible tickets |
| Median verified resolution | median of verified closure minus creation for eligible resolved tickets; reopen policy documented |
| SLA compliance | eligible resolved tickets closed within policy-adjusted deadline / eligible resolved tickets; show open overdue separately |
| Notice acknowledgement | acknowledged eligible recipients / snapshot of required recipients |
| Campaign participation | unique eligible stores with accepted valid submission / eligible invited stores; distinguish response rate and approvals |
| Turnover reporting completion | approved required returns / expected required returns; show submitted, pending review, rejected, missing separately |
| Turnover | sum of approved current returns for comparable period and basis; coverage reported; missing is not zero |
| Trading density | comparable approved turnover / corresponding occupied trading area; denominator and eligibility aligned |
| Footfall | sum or deduplicated count from authorised counter source with interval coverage; no fabricated estimate |
| Booking utilization | booked eligible space time / available space time excluding blackouts; state policy explicit |

When denominator is zero, return `null`/not applicable, not zero or 100%. Define comparison windows, timezone, revision and currency rules. Suppress/merge small groups according to approved disclosure policy; prevent differencing via overlapping filters where relevant. Verify sums against raw authorised fixtures and compare category totals to centre totals with suppression indicated. Include data dictionary in `docs/METRICS.md` and tests for missing returns, duplicate versions, denominator zero, changed occupancies, late corrections, category suppression, rounding and period boundaries. Provisional pilot adoption targets are business hypotheses, not guaranteed ROI.

### 13.2 Optional portfolio data lake (R3, not MVP)

```mermaid
flowchart LR
  A[Approved RDS extract] --> B[Encrypted regional S3 raw zone]
  B --> C[Glue ETL or scheduled validated transform]
  C --> D[Quarantine invalid rows]
  C --> E[Curated Parquet partitions]
  E --> F[Glue Data Catalog]
  F --> G[Athena workgroups]
  G --> H[Restricted reporting service]
  H --> I[Authorised executive dashboards]
```

Only implement after regional support, business case and data governance approval. Schedule incremental export using watermark + deterministic ID/revision, immutable batches and manifest (source timestamp, count, checksum, schema version), backfill/reconciliation and late-arriving correction handling. Separate raw, quarantine, curated and query-result buckets/prefixes with encryption and IAM; raw retention short and approved. Export minimised fields, no attachments, tokens or unnecessary personal data. Partition compressed Parquet by practical date/property strategy; avoid tiny file explosion. Glue Data Catalog tables, explicit schema, Athena workgroups with encrypted output, bytes-scanned limits and restricted access. Never expose AWS query credentials to browser. Query only through authorised reporting service; validate property scope and aggregates. Implement deletion/retention propagation where required. Compare simple partitioned S3 with Iceberg/S3 Tables only if history, compaction or upserts justify it; Redshift and BI licences only after evidence. No mandatory streaming pipeline, OpenSearch, data warehouse or ML for first release.

| Dataset | Grain and quality rule |
|---|---|
| `dim_property` | property and valid-time version |
| `dim_unit` | stable property/unit ID, area and valid interval |
| `dim_occupancy` | occupancy period and retailer category version |
| `fact_ticket_event` | unique event ID, valid transition order, scope consistency |
| `fact_campaign_response` | campaign/invitation/latest valid submission or response version |
| `fact_sales_return` | approved current revision per expected return/period, amount basis and currency |
| `fact_footfall` | authorised counter/interval; dedupe and coverage |
| `fact_exhibition_booking` | booking/version/space interval and state |

Data validation: schema check, duplicates, FK coverage, completeness, range, timestamps, reconciled amount and counts, late arrivals, freshness lag, scope. Quarantine malformed batches, publish status manifest, alert failed pipelines. Treat analytics as eventual consistency and show as-of. Build sample local transformation and SQL tests with synthetic data before creating lake infrastructure. Add optional CDK stacks behind feature flag; do not deploy or price as MVP default.

---

## 14. Cloudflare deployment specification

Define separate proposed hostnames (placeholders only): `demo.<approved-domain>`, `staging.<approved-domain>`, `app.<approved-domain>`, `api.<approved-domain>` and `api-staging.<approved-domain>`. Do not assume authority over mall domain or register a new one. Demo/staging protected appropriately; no index of private environments. Use Workers static assets or verified Next adapter; test dev and Worker runtime locally. Pin compatible Wrangler, framework, adapter and lockfile. Generate binding types; enable structured logs/traces with sampling and redaction, no sensitive payloads. Separate env configuration and secrets; use least scoped CI deploy tokens. Worker code stateless and safe across requests; no module-level mutable request data. Avoid unnecessary Cloudflare-to-AWS roundtrips; public asset CDN caching only. Set CSP, nosniff, referrer policy and appropriate frame restrictions; HSTS only after domain approval and validation. Use `Cache-Control: public, max-age=31536000, immutable` for hashed static assets where safe, shorter cache for approved public content, `private, no-store` for confidential responses; ensure PWA service worker does not cache API/private docs or auth callback. Test cache headers and cross-role browser session changes. Use R2 only for public approved media if required; no mandatory D1/KV/Durable Objects. Cloudflare Access protects staging for human testers when approved; it is not production app authorization.

For optional public forms, validate Turnstile token server-side using current official Siteverify API, validate hostname/action where configured, reject replay/expired tokens and use rate limits. Review external processing implications of token verification and form path. If production requires region-only processing, verify all providers against approved policy, not just storage region.

## 15. AWS infrastructure-as-code and deployment

Use CDK TypeScript; create explicit, separately deployable stacks with environment tags and outputs. Verify service availability and exact constructs before coding; use documented alternatives if a feature unavailable. No resource creation in this task by default. `cdk synth` locally where feasible; record any missing credentials/context; avoid synth-time live lookups in unit tests by parameterising configuration. Do not hardcode account IDs or secrets.

| Stack | Proposed resources |
|---|---|
| Foundation | Environment tags, KMS strategy, IAM deployment roles, budgets and notification contacts |
| Network | VPC in ≥2 AZs, private app/data subnets, SGs, explicit egress/endpoints; compare NAT vs endpoint fixed cost |
| Data | RDS PostgreSQL private encrypted instance, backup/PITR retention, deletion protection in production, secrets, optional Proxy; encrypted private S3 quarantine/approved buckets |
| Identity | Cognito pool, public PKCE app client, invitation policy, MFA, approved callback/logout origins |
| API | HTTP API JWT authorizer, routes, CORS/throttle, Lambda handlers, scoped roles, timeouts/concurrency, optional approved custom domain TLS |
| Jobs | SQS/DLQ, scheduled relay and jobs, Lambda consumers, SES identity/config where supported, least-privilege roles |
| Observability | Structured CloudWatch logs, dashboards, alarms, alert routes, CloudTrail/backup policy as approved |
| Analytics | Optional S3 zones, Glue catalog/ETL, Athena workgroup, scoped results; disabled by default |

Private subnet Lambda needs explicit service access; do not assume internet. Verify routes/SGs, DNS, endpoints vs NAT and SES/Secrets/SQS connectivity. Use S3 gateway endpoint where appropriate and available. DB not publicly accessible, no open 5432, restrict SG to backend/proxy. Runtime roles scoped to specific secrets/buckets/queues, migration role separate. Configure DB connection limits and Lambda reserved concurrency; load test before adding Proxy. Separate deployment IAM from application identity. Avoid destructive CDK removal policies in production; review change sets for DB replacement, bucket deletion, IAM changes. Backup before risky migrations; expand/contract strategy, backward compatible schema, dry-run and rollback. Do not automatically apply `cdk destroy` even for test stacks; require explicit environment approval.

### Pre-deployment checklist (human approval)

- Exact AWS account, region, service/feature availability and current quotas verified with official sources or approved AWS tooling.
- Exact Cloudflare account, zone/domain ownership, Workers plan, adapter compatibility and applicable protection entitlements verified.
- Cost estimate using current pricing, credit eligibility, usage assumptions and alert recipients approved.
- Data categories, approved regions, data flows and processing agreement signed off; mall sponsor and security owner identified.
- Identity, email domain/SES access, network egress, certificates, secret management and backup policy confirmed.
- Staging deploy and isolation tests, restore drill, migration rollback and user acceptance completed; explicit release approval.

## 16. CI/CD, reliability and operations

GitHub Actions PR workflow: install frozen lockfile → lint → format check → typecheck → unit/contract tests → real local PostgreSQL integration tests → portal/api builds → Playwright smoke → secret/dependency/IaC scan → CDK synth (where supported). Upload reports/screenshots without credentials or private records. Require protected branches and human review for production. Deploy staging only when separately authorised; use AWS OIDC role scoped to account/environment and Cloudflare scoped token in protected CI secrets. No long-lived AWS credentials in CI. Review IaC diff and schema migrations before deployment. Staging synthetic data only. Promote tested artifact with versioned release and approved rollback. Cloudflare Worker rollback/version approach verified using current tooling; AWS previous Lambda versions and compatible DB schema; recovery not simply revert destructive migration. Write runbooks for outage, bad deploy, failed migration, DLQ replay, SES bounce, secret rotation, revoked user, compromised account, backup restore and data export. Keep external emergency process outside app.

### Service targets (provisional, not SLA)

| Objective | Initial planning target |
|---|---|
| Accessibility | WCAG 2.2 AA target; keyboard, screen reader, contrast and mobile checks |
| Common API reads | p95 under 750 ms at agreed pilot load; report cold-start and upload exceptions separately |
| Web experience | target LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 under measured agreed conditions; report actual results |
| Availability | provisional 99.9% monthly goal after architecture/budget approval |
| Recovery | provisional RPO ≤24h and RTO ≤8h; prove via isolated restore drill |
| Data isolation | no unresolved critical/high cross-scope findings before production |

Instrument structured logs with request ID, correlation ID, route, status, duration, safe error code. Redact identifiers where not needed, never log tokens, full request body, raw sales or signed URLs. Correlate Cloudflare and AWS requests without sharing confidential data. Monitor API p95/5xx, Lambda errors/throttles/concurrency, database connections/storage/CPU, queue age/DLQ, backup success, scan failures, notification bounces and scheduled job freshness. Create actionable alarms with named owners; no real alert destinations until approved. Define severity levels, escalation, containment, evidence preservation, designated client notification, recovery and postmortem. Track dependency and runtime updates. CloudTrail is infrastructure audit, not business audit.

### Cost discipline

Historical blueprint allowances: R0 synthetic demo (free tier assumed), R1 pilot R1,600/month, production planning baseline R4,800/month. These are illustrative unverified allowances, not quotations or guaranteed caps. Current region prices, VAT, FX, credits, plan entitlements, high availability, NAT/endpoints, RDS Proxy, logs, transfer, backups, scans, email, WAF, support and analytics may substantially change them. Default local prototype has no paid cloud resources. Document cost assumptions (users, requests, storage, email, compute, DB size, data transfer and analytics scan). Create budgets/alerts only after approval; AWS Budgets alerts do not automatically cap spending. Tag all resources `product`, `environment`, `owner`, `cost-centre`; bound concurrency, log retention, S3 lifecycle and Athena scan usage. Avoid unnecessary fixed infrastructure and don't add enterprise features merely to appear premium. Obtain approved current estimate before provisioning.

---

## 17. Test strategy and acceptance matrix

Write tests alongside implementation. Use synthetic fixtures and isolated DB, queues/mail capture. Never claim tests passed unless run successfully. Report exact commands, counts and failures. Test both demo and real local integration paths. Implement a meaningful seed and stable selectors, not brittle snapshot-only coverage.

| Suite | Required evidence |
|---|---|
| Unit/domain | state machines, permission policy, date/currency rules, KPI formulas, input validation, idempotency keys |
| Integration/PostgreSQL | migrations, foreign keys, scoped queries/RLS, connection pool isolation, concurrent booking and occupancy conflicts, transaction rollback, outbox atomics |
| API/contract | schemas, HTTP codes, auth claims, current memberships, pagination/filter validation, error safety, idempotency replay/conflict |
| Security negative | cross-org/store reads/writes/search/exports/download, stale membership, role escalation, contractor scope, finance aggregation leakage, signed URL access, untrusted upload, no private caching |
| Async | duplicate SQS delivery, retry, DLQ, outbox relay crash, scheduled threshold dedupe, notification failure, hold expiry |
| E2E | all showcase journeys; desktop 1440×900, tablet 768×1024, mobile 390×844 (and narrow 320px); deep links and keyboard navigation |
| Accessibility | automated axe checks plus manual focus, labels, keyboard dialog/menus, chart/table alternatives, contrast, reduced motion |
| Resilience/performance | agreed pilot load, bounded concurrency, p95 measurements, DB connection safety, restore/rollback and simulated outage |
| Analytics | reconciliation, missing vs zero, denominator zero, revision, date alignment, small group policy, export authorization |
| Environment | production rejects mock adapter/demo login; staging isolated; no credentials in bundle; no real external sends in demo/tests |

### Mandatory negative scenarios

- Store A attempts direct URL and API access to Store B ticket, document, sales return, export and search results: denied consistently, no metadata leakage.
- Property A user attempts another organisation's data; mixed-scope request IDs rejected even if valid UUIDs.
- A previously authorised user is offboarded while holding a still-valid access token: next sensitive call denied.
- Contractor tries to close own job or inspect unrelated tenant profile: denied; facilities verifies completion.
- Store attempts finance review of own return; marketing attempts raw sales export: denied.
- Two simultaneous booking confirmations for overlapping space intervals: at most one succeeds; second receives clear conflict.
- Retried mutation with same idempotency key does not duplicate records; changed body with same key conflicts.
- Quarantined/rejected/expired document URL issuance fails; verify upload size/type after object exists; do not trust browser MIME.
- Private response not stored by browser service worker or shared CDN; switching identity clears sensitive query caches.
- Simulated network error on submit preserves safe UX, no silent data loss; retry uses same key. Offline UI clearly indicates no request delivered.

## 18. Implementation plan for Codex (work packages)

Work sequentially through vertical slices. These are work packages rather than promises of elapsed time. Keep `docs/BUILD_STATUS.md` current with status (`not_started/in_progress/verified/blocked/deferred`), actual test evidence, open risks and next action. If the environment has no browser/test runner/cloud credentials, do not invent output; complete what can be verified locally and record blocked steps.

| WP | Scope | Definition of done |
|---|---|---|
| 00 Discovery | Repo audit, constraints, ADRs, build plan, source docs | No destructive changes; decisions documented; initial commands run |
| 01 Foundation | Monorepo, UI tokens, shell, routing, fixtures, demo adapter, local scripts | Runnable portal, theme, accessible responsive navigation, role demo banner |
| 02 Registry & map | Properties, units, occupancies, directory/profile, SVG layers | Persistent functional demo; filters, map selection and profile share IDs |
| 03 Operational slice | Maintenance, contractor work order, notices, docs demo | Full cross-role flows, history/KPI refresh, no inert controls |
| 04 Commercial demo | Campaigns, exhibitions, turnover, compliance, reports | All showcase workflows functional with consistent synthetic data; negative demo rules |
| 05 Demo QA | Mobile, accessibility, tests, screenshots, guided showcase | `dev:demo` reproducible; tests reported; demo mode clearly labelled; no cloud cost |
| 06 Data & auth | PostgreSQL migrations, local auth adapter, membership, scoped repos/RLS | Real DB integration and cross-scope tests pass; no mock production fallback |
| 07 Real operational API | Registry, notices, tickets, file contracts, audit, outbox | Full local client→API→DB journey; authorisation and concurrency evidence |
| 08 Async & commercial API | Queue/schedule contracts, review flows, booking, turnover, compliance | Duplicate delivery, booking conflict, finance restrictions tested; real external sends disabled |
| 09 Reporting | SQL metric dictionary, scoped read models, export/reconciliation | KPIs derived and reconciled; confidentiality tests; optional lake design separate |
| 10 Infrastructure | CDK, Wrangler, IAM, networking, identity, private storage, CI | Synth/build checks, region/cost preflight; no deployment without permission |
| 11 Authorised staging | Approved staging account/domain/credentials, synthetic staging deployment | Only after explicit approval; E2E, monitoring, security and restore evidence |
| 12 Pilot readiness | UAT, training, onboarding, support/rollback, risk acceptance | Named sponsor approves scope/data/cost, designated owners, no critical/high issues |
| 13 Expansion | Portfolio, approved integrations, analytics lake, AI/3D | Separate demand, governance and procurement gates; no automatic enablement |

### Indicative leadership sequence

Week 1: experience prototype. Weeks 2–3: foundations and approved infrastructure preparation. Weeks 4–6: core operations. Weeks 7–9: commercial modules as approved. Weeks 10–12: controlled pilot, training, acceptance and recovery testing. These are prior planning assumptions only, not guaranteed delivery dates. Re-estimate based on verified requirements and engineering capacity. Prototype can be delivered before paid infrastructure. Pilot with 5–10 stores after security acceptance, measure baseline and compare equivalent periods, capture feedback, then decide expansion.

## 19. Documentation and developer handover

Create and maintain:

- `README.md`: product purpose, screenshots, prerequisites, exact installation/run/test commands, demo identities (fictional only), setup troubleshooting, environment modes and data restrictions.
- `docs/ARCHITECTURE.md`: C4-style context/container diagrams, provider boundary, regional preflight and ADR links.
- `docs/adr/`: numbered records with decision, alternatives, rationale, consequences and verification status.
- `docs/PRODUCT_REQUIREMENTS.md`: scope, workflows, release flags, acceptance criteria and exclusions.
- `docs/BUILD_STATUS.md`: progress, tests actually run, failures, blocked/deferred tasks, next action.
- `docs/API.md` and `openapi.yaml`: endpoints, schemas, scopes, errors, idempotency, pagination.
- `docs/DATABASE.md`: ERD, migrations, constraints, seed and RLS patterns.
- `docs/PERMISSIONS.md`, `docs/THREAT_MODEL.md`, `docs/DATA_FLOW.md`, `docs/PRIVACY_CHECKLIST.md`.
- `docs/METRICS.md`: metric definitions, source/grain, coverage, freshness, access/suppression.
- `docs/DEPLOYMENT.md`, `docs/COST_MODEL.md`, `docs/RUNBOOKS.md`: environment setup, commands, approvals, rollback, costs and operations.
- `docs/PILOT.md`: role training, acceptance checklist, baseline, adoption and escalation process.
- `docs/DEMO_SCRIPT.md`: exact showcase sequence with screenshots and reset instructions.

Use Mermaid for architecture, workflow and ERD where appropriate; keep readable plain text explanation for leadership. No unsupported claims or fictional client data represented as real. Document vendor dependencies and licensing assumptions. Do not use personal credentials, real tenant files, or sensitive source data in documentation.

## 20. Outstanding decisions and authoritative references

Before using live accounts or integrating existing systems, obtain client confirmation of current mall software (MRI or other), authorised unit/tenant register and floor plan, reporting obligations/VAT basis, maintenance SLA policy, campaign approval process, exhibition rates and space rules, retention and access policy, procurement/hosting requirements, identity/email domains, support hours, incident process and budget. Obtain integration rights and sandbox credentials separately. Treat possible integration as adapter interfaces and synthetic import/export until approved; no scraping private systems or duplicating lease accounting. Verify partnership terms, IP ownership, financial arrangements and conflicts of interest outside software implementation.

Source context: *Newmarket ONE — Cloud Architecture & Delivery Blueprint* (version 3.0, November 2026), *Newmarket ONE — Management Proposal* and the prior platform proposal. This prompt consolidates the architecture and adds implementation-level choices. Earlier connected AWS Core, AWS Data Analytics and Cloudflare queries returned no usable results; regional availability, prices and current framework support remain preflight checks. The prompt is not a tested deployment or binding commercial agreement.

Official docs to verify during implementation (URLs are entry points; consult current provider documentation rather than assuming past versions):

- Cloudflare Next.js: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- Cloudflare OpenNext: https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/
- Cloudflare Workers: https://developers.cloudflare.com/workers/
- Cloudflare Turnstile: https://developers.cloudflare.com/turnstile/
- Cloudflare R2: https://developers.cloudflare.com/r2/
- AWS regional services: https://aws.amazon.com/about-aws/global-infrastructure/regional-product-services/
- AWS API Gateway JWT authorizers: https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html
- Amazon Cognito: https://docs.aws.amazon.com/cognito/
- AWS Lambda/RDS: https://docs.aws.amazon.com/lambda/latest/dg/services-rds.html
- RDS Proxy planning: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy-planning.html
- AWS CDK: https://docs.aws.amazon.com/cdk/v2/guide/home.html
- Amazon SQS: https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html
- EventBridge Scheduler: https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html
- Amazon S3: https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html
- Amazon SES: https://docs.aws.amazon.com/ses/
- AWS Glue: https://docs.aws.amazon.com/glue/
- Athena workgroup cost controls: https://docs.aws.amazon.com/athena/latest/ug/workgroups-manage-queries-control-costs.html
- AWS Pricing Calculator: https://calculator.aws/
- PostgreSQL RLS: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- WCAG: https://www.w3.org/TR/WCAG22/

---

## 21. Final delivery command to Codex

**Start now with WP00, then implement WP01–WP05 in sequence as a working local demonstration.** Do not respond with a plan alone; inspect the repo, scaffold or extend it, implement the actual app, run tests and make it visually polished. Where appropriate, prepare the remaining backend work packages in the same repo and proceed locally as resources permit. Keep the demo deployable independently of AWS. Prioritise completing a usable vertical slice over scattering unfinished pages across the project. Implement core workflows with real domain logic and persist fictional demo state; make every visible action meaningful. Do not deploy, purchase services, alter DNS, send messages or create external resources without explicit permission. No real mall data until the approved pilot.

At the end of each execution session, report:

1. What was implemented and where (file paths and features).
2. How to start the app locally and run the demonstration.
3. Tests and checks actually executed, with results and failure details.
4. Screenshots or visual evidence if browser tooling was available; otherwise state that visual verification is outstanding.
5. Decisions, assumptions, limitations, security issues and remaining tasks.
6. The next highest-value work package and any exact approvals or credentials needed (never request secret values in chat).

**Success:** a reviewer can run Newmarket ONE locally, complete the management–retailer–contractor workflows, observe accurate state changes and business metrics, and understand a credible path from the demonstration to a secure, regional, multi-property operational platform. Production readiness is a separate, evidence-based acceptance decision.
