# TrackFlow Backend Architecture Proposal

**Status:** First draft for CTO review (Andrés Kim)
**Scope:** How the TrackFlow backend should be structured before the team sets up the environment and writes the first endpoints. This document contains no code; it records decisions, the reasoning behind them and the risks we see.

---

## 1. Context: what the backend has to serve

TrackFlow is a last-mile logistics and warehousing company with two warehouses (Los Angeles and Zaragoza), two markets (United States and Spain), around 130 employees and 8 carriers. The facts that drive the architecture are:

| Business fact | Consequence for the backend |
|---|---|
| The two warehouses run **different systems** (a commercial WMS and an advanced spreadsheet) and nobody sees global stock. | The backend must expose **one unified inventory API** and hide each warehouse system behind its own adapter. |
| **8 carriers** (UPS, FedEx, DHL, MRW, SEUR and two local carriers), each with its own portal and data format. | Tracking and carrier selection need **one internal model** of a shipment, with one adapter per carrier. |
| Orders arrive by **email in different formats** and are retyped by hand. | Order ingestion is its own responsibility, separate from the rest of the order lifecycle. |
| Returns are **18–25% of volume** and every decision is manual. | Returns are a full domain with its own rules engine, configurable per client brand. |
| Customer service handles **B2B brands and B2C recipients** by email, WhatsApp and phone; about 80% of questions are repetitive. | The future CX agent and the ticket system will consume the same tracking and returns data as the internal tools. |
| The service is **24/7** and the public tracking portal must always answer. | We need a long-running, always-available API, not something that only wakes up on demand. |
| The current stack is a **patchwork**: point-to-point Python scripts, an ERP from the early 2010s, databases in two cloud providers, no telemetry. Deploying a feature takes 1–2 weeks. | The biggest problem is **fragmentation**. The new backend must give the team *one* place, *one* set of conventions and *one* deployable to reason about. |
| The tech team is **7 people** in Zaragoza. | The operational cost of the architecture has to fit a small team. |

The frontends already exist as separate applications in this monorepo:

- `uis/website/`: public corporate site (React + Vite, deployed on Cloudflare Pages).
- `uis/backoffice/`: internal operations dashboard (React + Vite, currently running on demo data with no backend).

Both will become clients of the backend described here.

---

## 2. Chosen pattern: layered architecture, organised as a modular monolith

### 2.1 The decision

We propose **one FastAPI application** (`services/trackflow-api/`) that is:

1. **Split vertically by business domain:** inventory, orders, shipments, carriers, returns, support, accounts and analytics. Each domain is a self-contained Python package.
2. **Split horizontally into layers inside each domain:**

```
HTTP request
   │
   ▼
Router (router.py)          → HTTP only: paths, status codes, request/response models
   │
   ▼
Service (service.py)        → business rules: "can this return be auto-approved?"
   │
   ▼
Repository (repository.py)  → reading and writing TrackFlow's own data
   │
Integration adapters        → talking to external systems (carriers, WMS, ERP)
```

Each layer only calls the layer below it. Routers never contain business rules, and services never know about HTTP.

### 2.2 Why this pattern fits TrackFlow (and not a generic preference)

- **The real problem is fragmentation, not scale.** TrackFlow handles hundreds of orders a day across two warehouses, a volume one well-structured application handles easily. What hurts today is logic scattered across undocumented scripts. A single application with strict internal boundaries fixes that; splitting into many services would recreate the scattering at the network level.
- **The domains share data constantly.** An order becomes a shipment; a shipment can become a return; a return touches inventory; all of them feed customer service and the executive dashboard. Inside one application these are function calls between modules with clear interfaces. Across separate services every one of these hops would be a network call that can fail.
- **A team of 7 can operate it.** One codebase, one deployment, one log stream, one environment set-up with `uv`. This directly attacks the current 1–2 week deployment cycle.
- **The layers isolate the messy outside world.** Two different warehouse systems and 8 carrier APIs are exactly the kind of external detail that must not leak into business rules. The adapter layer lets the services work with *one* `Shipment` concept regardless of whether the data came from UPS or SEUR.
- **The domain split matches the organisation.** Each domain maps to a department in the company briefing (Warehouse Operations → inventory/orders, Last Mile → shipments/carriers, Reverse Logistics → returns, Customer Experience → support, Commercial → accounts, Executive → analytics). Ownership and conversations with each department stay clear.
- **It leaves a door open.** If one domain later needs to scale or deploy independently (the most likely candidate is the tracking aggregator that polls 8 carriers), a well-bounded module can be extracted into its own service in `services/` without rewriting the others.

### 2.3 Alternatives considered

| Pattern | Why we are not choosing it now |
|---|---|
| **MVC** | MVC assumes the server also renders the views. At TrackFlow the views are separate React applications (`uis/website`, `uis/backoffice`). The backend only returns JSON, so the "View" part has no place. We keep the useful idea (separating the data model from the logic that handles requests) through the layers above. |
| **Serverless (one function per endpoint)** | TrackFlow has steady 24/7 traffic, so the main benefit (paying only for occasional use) is small. Functions would also add cold starts on the public tracking portal, spread logic across dozens of small deployments, and make it harder to share the domain model. It would repeat today's "many disconnected scripts" problem in a new form. Serverless could make sense later for isolated jobs (for example, generating the Monday 7:00 executive report). |
| **Microservices from day one** | The repository template itself recommends a centralised API and warns against starting with many microservices. With 7 engineers, no centralised telemetry and no service-to-service experience yet, the operational overhead would outweigh the benefit. |

---

## 3. Proposed folder and module structure

The service lives at `services/trackflow-api/`. This follows the `services/` README, which asks for one sub-folder per service with its own documentation.

```
services/
└── trackflow-api/
    ├── README.md               # how to run, test and configure this service
    ├── pyproject.toml          # dependencies (managed with uv)
    ├── uv.lock                 # exact versions, committed for reproducibility
    ├── .env.example            # documented variables, no real values
    ├── app/
    │   ├── __init__.py
    │   ├── main.py             # creates the FastAPI app, CORS, includes routers
    │   ├── core/               # cross-cutting, no business rules
    │   │   ├── __init__.py
    │   │   ├── config.py       # reads environment variables into one settings object
    │   │   ├── dependencies.py # shared Depends(): settings, current user, pagination
    │   │   ├── errors.py       # common error types and HTTP error mapping
    │   │   └── logging.py      # structured logging (base for centralised telemetry)
    │   ├── domains/            # one package per business domain
    │   │   ├── __init__.py
    │   │   ├── inventory/
    │   │   │   ├── __init__.py
    │   │   │   ├── router.py       # APIRouter(prefix="/inventory", tags=["inventory"])
    │   │   │   ├── schemas.py      # Pydantic request/response models
    │   │   │   ├── service.py      # stock rules, low-stock thresholds
    │   │   │   └── repository.py   # data access for products and movements
    │   │   ├── orders/          # same four files
    │   │   ├── shipments/       # same four files
    │   │   ├── carriers/        # same four files (+ selection.py for the scoring engine)
    │   │   ├── returns/         # same four files (+ rules.py for per-client approval rules)
    │   │   ├── support/         # same four files (tickets; base for the CX agent)
    │   │   ├── accounts/        # same four files (client brands, contracts)
    │   │   └── analytics/       # same four files (KPIs, reports; read-only)
    │   ├── integrations/       # adapters to external systems, one per provider
    │   │   ├── __init__.py
    │   │   ├── carriers/       # base.py (common interface), ups.py, fedex.py, dhl.py, mrw.py, seur.py, ...
    │   │   ├── warehouses/     # base.py, los_angeles_wms.py, zaragoza_sheet.py
    │   │   ├── erp/            # legacy ERP client
    │   │   └── email/          # inbound order emails
    │   └── health/
    │       ├── __init__.py
    │       └── router.py       # GET /health, used by monitoring
    └── tests/
        ├── conftest.py
        └── domains/            # mirrors app/domains/, one test folder per domain
```

### 3.1 Separation criteria

- **By domain first (`app/domains/<domain>/`).** Everything a developer needs to change "how returns work" lives in `domains/returns/`. This is the domain separation from the course module *Separación por Dominios y Responsabilidades en Python*. It keeps changes local and makes code review per department possible.
- **By responsibility inside each domain.** The same four files appear everywhere:
  - `router.py`: HTTP concerns only.
  - `schemas.py`: Pydantic models that define and validate what goes in and out of the API.
  - `service.py`: business rules, independent of HTTP.
  - `repository.py`: TrackFlow's own data.

  Because every domain looks the same, a new team member who understands one domain understands all of them.
- **External systems are isolated (`app/integrations/`).** Carrier, warehouse and ERP specifics live behind a common interface per family (`carriers/base.py`, `warehouses/base.py`). The `shipments` service asks "what is the status of this shipment?"; only the adapter knows how UPS or MRW answer that question. Adding a ninth carrier means adding one file, not touching business logic.
- **Cross-cutting code is shared but rule-free (`app/core/`).** Configuration, shared dependencies, error handling and logging are used by every domain but contain no business decisions.
- **Dependency direction is one-way.** `router → service → repository / integrations`. Domains talk to each other only through the other domain's `service.py` (for example, `returns.service` calls `inventory.service` to restock). They never import another domain's repository or read its data directly.
- **Imports are absolute** (`from app.domains.inventory.service import ...`), as PEP 8 recommends. Relative imports are allowed only inside the same domain package.

---

## 4. FastAPI routers and endpoints by domain

Each domain exposes one `APIRouter` with its own `prefix` and `tags`. `main.py` only assembles them with `app.include_router(...)`. All business endpoints are versioned under `/api/v1`, so a future `/api/v2` can coexist without breaking the frontends.

| Router (prefix) | Main consumers | Representative endpoints | Grouping criterion |
|---|---|---|---|
| `/api/v1/inventory` | Backoffice, ops team, purchasing alerts | `GET /products` (filter by warehouse, category, low stock) · `GET /products/{sku}` (stock in both warehouses) · `GET /products/{sku}/movements` · `POST /movements` · `GET /alerts/low-stock` | Unified stock view of both warehouses. |
| `/api/v1/orders` | Backoffice, email ingestion | `GET /orders` · `GET /orders/{order_id}` · `POST /orders` · `POST /orders/ingest` (parsed email) · `PATCH /orders/{order_id}/status` | Order lifecycle before it becomes a shipment. |
| `/api/v1/shipments` | Backoffice, CX agent, public tracking | `GET /shipments` · `GET /shipments/{shipment_id}` · `GET /shipments/{shipment_id}/events` (unified tracking timeline) · `POST /shipments` | One shipment model, whatever the carrier. |
| `/api/v1/tracking` (public) | Public tracking portal for recipients | `GET /tracking/{tracking_code}` (limited, read-only data, no personal details beyond what the recipient needs) | Kept **separate** from `/shipments` on purpose: different audience, no login, stricter data exposure and rate limiting. |
| `/api/v1/carriers` | Last-mile coordinators, analytics | `GET /carriers` · `GET /carriers/{carrier_id}` · `POST /carriers/recommendation` (destination, weight, urgency → ranked options with reasons) · `GET /carriers/{carrier_id}/performance` | Carrier catalogue, selection engine and performance. |
| `/api/v1/returns` | Reverse logistics team, CX agent | `GET /returns` · `POST /returns` (return request) · `GET /returns/{return_id}` · `POST /returns/{return_id}/decision` (approve/reject, auto or manual) · `POST /returns/{return_id}/inspection` · `GET /returns/rules/{client_id}` · `PUT /returns/rules/{client_id}` | Return flow with per-client rules. |
| `/api/v1/support` | CX agents, future CX AI agent | `GET /tickets` · `POST /tickets` · `GET /tickets/{ticket_id}` · `PATCH /tickets/{ticket_id}` · `POST /tickets/{ticket_id}/escalate` | Unified ticketing across email, WhatsApp and phone. |
| `/api/v1/accounts` | Commercial team | `GET /clients` · `GET /clients/{client_id}` · `GET /clients/{client_id}/contracts` · `GET /clients/{client_id}/health` (renewal risk) | Client brands and contracts (future CRM integration). |
| `/api/v1/analytics` | Executive dashboard, weekly report | `GET /kpis` (filter by country and date range) · `GET /kpis/countries` (US vs Spain) · `GET /reports/weekly` | **Read-only** aggregations from other domains. Analytics never writes operational data. |
| `/api/v1/applications` (public) | Public website form | `POST /applications` (the application form on `/application.html`, today submitted only in simulation) | Public entry point, validated with Pydantic, separate from internal data. |
| `/health` | Monitoring | `GET /health` | Not versioned, so monitoring keeps working across API versions. |

Conventions that apply to every router:

- Plural nouns for resources and HTTP verbs for actions (`POST /returns`, not `/createReturn`). We avoid a single catch-all endpoint like `/api?action=create&type=return`, which the course flags as an anti-pattern.
- Path parameters for identity (`/shipments/{shipment_id}`), query parameters for filters (`?warehouse=Zaragoza&low_stock=true`).
- Correct status codes: `201` on creation, `404` when a resource does not exist, and `422` comes for free from Pydantic validation.
- Request and response bodies are always Pydantic models from the domain's `schemas.py`. These models feed the automatic OpenAPI documentation at `/docs`, which becomes the contract the frontend team reads.
- Field names follow the domain model already agreed in Milestone 2 (`src/types/models.ts`: `Product`, `Shipment`, `Carrier`, `InventoryMovement`, `Destination`), so the TypeScript types and the Pydantic schemas describe the same entities.

---

## 5. Research: standard FastAPI project structure and how it shaped this proposal

### 5.1 What we looked at

1. **FastAPI official docs, "Bigger Applications – Multiple Files"** ([fastapi.tiangolo.com/tutorial/bigger-applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/)). The reference structure is an `app/` package with `main.py`, a `dependencies.py` for shared dependencies, a `routers/` package with one file per resource, and an `internal/` package. Each router is an `APIRouter` declared with a `prefix`, `tags` and optional `dependencies`, and `main.py` mounts them with `app.include_router()`.
2. **FastAPI official docs, "CORS (Cross-Origin Resource Sharing)"** ([fastapi.tiangolo.com/tutorial/cors](https://fastapi.tiangolo.com/tutorial/cors/)). It defines an origin as protocol + domain + port and shows `CORSMiddleware` with an explicit `allow_origins` list. It warns that wildcards (`"*"`) cannot be combined with credentials.
3. **FastAPI official docs, "Settings and Environment Variables"** ([fastapi.tiangolo.com/advanced/settings](https://fastapi.tiangolo.com/advanced/settings/)). Configuration lives in a `config.py` with a settings class (`BaseSettings` from `pydantic-settings`), values come from environment variables or a `.env` file, and the settings object is provided through a cached dependency so tests can override it.
4. **Official Full Stack FastAPI Template** ([github.com/fastapi/full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template)). A single repository with separate `backend/` and `frontend/` folders, configuration through a root `.env`, and a frontend API client generated from the backend's OpenAPI schema.
5. **Course modules** in this sprint: common backend architectures, domain separation in Python, introduction to FastAPI (Pydantic request/response models, 422 on invalid input, `APIRouter`), and Python environment management with `uv` (`pyproject.toml` + `uv.lock` committed, `.venv/` ignored).

### 5.2 How these conventions appear in our structure

| Convention found | Origin | Where it appears in this proposal |
|---|---|---|
| `app/` package with a thin `main.py` that only creates the app and includes routers | FastAPI docs, Bigger Applications | `app/main.py` |
| One `APIRouter` per area, with `prefix` and `tags`, mounted via `include_router` | FastAPI docs, Bigger Applications | One `router.py` per domain (§4) |
| Shared dependencies in `dependencies.py` | FastAPI docs, Bigger Applications | `app/core/dependencies.py` |
| Settings in `config.py`, read from environment variables / `.env`, injected as a dependency | FastAPI docs, Settings | `app/core/config.py`, `.env.example` |
| Explicit CORS origins through `CORSMiddleware` | FastAPI docs, CORS | §6.3 |
| Separate backend and frontend folders in one repository | Full Stack FastAPI Template | `services/trackflow-api/` alongside `uis/` |
| Pydantic models for validation and serialisation | Course: Introduction to FastAPI | `schemas.py` per domain |
| `pyproject.toml` + `uv.lock` committed, `.venv/` ignored | Course: Python environment management | Service root |

### 5.3 Where we deliberately deviate, and why

- **`domains/<domain>/router.py` instead of a flat `routers/` folder.** The official tutorial groups by *file type* (all routers together), which works well for small apps. With 8+ domains, each needing routers, schemas, services and repositories, grouping by type would scatter one feature across four distant folders. We keep the official building blocks (`APIRouter`, `prefix`, `tags`, `include_router`) but group them **by domain**. This applies the course's domain-separation principle to the FastAPI conventions.
- **`integrations/` instead of `internal/`.** The tutorial's `internal/` holds code shared across the organisation. Our equivalent need is isolating *external* systems (8 carriers, 2 warehouse systems, the ERP), so we give it a name that says exactly that.
- **`pydantic-settings` is the documented way to handle configuration**, but it is an extra package. Whether we add it, or read environment variables with the standard library at first, is listed as an open decision (§8). Either way, configuration stays in one place: `config.py`.

---

## 6. Frontend and backend as separate systems

### 6.1 Repository strategy: keep the monorepo

We keep frontends and backend in **this monorepo** (`uis/` + `services/`), as the Full Stack FastAPI Template does with `frontend/` and `backend/`:

- A change that touches the API contract and the screen that uses it can go in **one Pull Request**, reviewed together.
- The domain model is already shared knowledge in the repo (`src/types/models.ts`, `packages/shared/types/`). The Pydantic schemas will mirror those names.
- Agent rules, memory bank and documentation (`AGENTS.md`, `memory-bank/`, `docs/`) already live here and apply to the backend too.

Being in one repository does **not** make them one system. Each application keeps its own dependencies (`pnpm` for the UIs, `uv` for the API), its own build and its own deployment. The website is already deployed independently on Cloudflare Pages.

### 6.2 Communication: HTTP + JSON through a versioned API

- The frontends talk to the backend **only through HTTP requests to `/api/v1/...`**. They never connect to a database or a carrier API directly.
- The **OpenAPI schema** generated by FastAPI (`/docs`, `/openapi.json`) is the contract between the teams. The Full Stack template goes one step further and generates a typed frontend client from it; we list that as a later improvement.
- The backoffice will replace its local demo data (`uis/backoffice/src/data/demoData.ts`) **one section at a time** with calls to the matching router. That order follows the domains (inventory first, then shipments, carriers and returns).
- The public website only calls **public** endpoints (`/api/v1/tracking/...`, `/api/v1/applications`). Internal endpoints are never needed by, nor reachable from, the public site.

### 6.3 CORS

The browser blocks requests from one origin to another unless the backend allows it. Our origins are different (different ports locally, different domains in production), so the API must configure `CORSMiddleware` with an **explicit list** of origins, never `"*"`:

| Environment | Allowed origins (examples) |
|---|---|
| Local / Codespaces | `http://localhost:3000` (website), `http://localhost:3001` (backoffice) |
| Production | `https://trackflow-2s1.pages.dev` (current website deployment), the future backoffice domain |

The list is **not hard-coded**: it comes from an environment variable (for example `CORS_ORIGINS`) read in `config.py`, so each environment declares its own frontends.

### 6.4 Environment variables

| Where | Variable (examples) | Purpose |
|---|---|---|
| Backend `.env` | `APP_ENV`, `CORS_ORIGINS`, `DATABASE_URL`, carrier API keys (`UPS_API_KEY`, `SEUR_API_KEY`, ...), ERP credentials | Configuration and secrets, read once through `config.py` |
| Frontend `.env` | `VITE_API_BASE_URL` (e.g. `http://localhost:8000/api/v1` locally) | Where each UI finds the API; differs per environment |

Rules:

- Commit **`.env.example`** files with variable names and safe placeholder values. **Never commit `.env`.** When the service is created, the root `.gitignore` (today it only ignores `node_modules/`) must add `.env`, `.venv/`, `__pycache__/` and `.pytest_cache/`.
- **Anything prefixed `VITE_` ends up in the browser bundle**, so it is public by definition. No secret (carrier keys, database URLs) may ever be a frontend variable; secrets live only in the backend.
- The API runs on port **8000**, which the devcontainer already forwards; the website uses 3000 and the backoffice 3001.

---

## 7. Risks and points of attention

1. **Business logic leaking into routers.** If developers write return-approval rules or carrier scoring directly inside endpoint functions, the same rule will soon be duplicated (one copy for the backoffice endpoint, another for the CX agent) and the copies will drift. That is exactly how TrackFlow ended up with undocumented point-to-point scripts. *Mitigation:* routers only translate HTTP ↔ service calls; code review rejects rules in `router.py`.
2. **Domains reaching into each other's data.** If `returns` reads the inventory tables directly instead of calling `inventory.service`, the module boundaries become decorative. Any later change to inventory breaks returns silently, and extracting a domain into its own service becomes impossible. *Mitigation:* the one-way dependency rule (§3.1), checked in review.
3. **Carrier or warehouse specifics leaking out of `integrations/`.** If UPS-specific status codes appear in the `shipments` service, adding or changing a carrier means editing business logic in many places. The "unified tracking" goal fails. *Mitigation:* every carrier adapter maps to TrackFlow's internal shipment statuses before returning.
4. **"Temporary" `allow_origins=["*"]`.** It is the quickest way to make a CORS error go away during development, and it tends to reach production. With internal endpoints (inventory, client contracts) that is a real exposure. *Mitigation:* origins always come from `CORS_ORIGINS` per environment; a wildcard is never accepted in review.
5. **Secrets in the repository or the frontend bundle.** A committed `.env`, or a carrier API key placed in a `VITE_` variable, exposes credentials publicly. *Mitigation:* `.env` in `.gitignore`, `.env.example` only, secrets backend-only.
6. **One giant `main.py`.** Without the per-domain routers, all endpoints end up in one file. That causes merge conflicts in every PR for a 7-person team and makes ownership unclear. *Mitigation:* `main.py` only creates the app and calls `include_router`.
7. **Public and internal data mixed.** If the public tracking portal reuses the internal `/shipments` response, it may expose client names, internal costs or full addresses. *Mitigation:* separate `/tracking` router with its own, minimal response schema.
8. **Unreproducible environments.** Installing packages with `pip install` instead of `uv add`, or not committing `uv.lock`, brings back "works on my machine" between Zaragoza and Los Angeles. *Mitigation:* `uv add` / `uv sync` only; `pyproject.toml` and `uv.lock` change together in the same PR.
9. **Ambiguity in the source documentation.** `CONTEXT.md` names Thomas Harry as founder and CEO in one section and Daniel Espinoza as CEO in another. This does not change the architecture, but executive-dashboard requirements should be confirmed with whoever actually owns them before the `analytics` domain is designed.

---

## 8. Open decisions for the next sprint

These are intentionally **not** decided in this document and need input from the CTO or the departments:

- **Persistence:** which database will be TrackFlow's own source of truth, and how it relates to the two existing cloud providers. The repository layer is designed so this choice does not affect services or routers.
- **Authentication and roles:** how warehouse operators, coordinators, CX agents, account managers and executives authenticate, and which routers each role can use. Public routers (`/tracking`, `/applications`) stay unauthenticated but rate-limited.
- **Configuration library:** `pydantic-settings` (as the FastAPI docs recommend) or plain environment-variable reading in `config.py` for the first iteration.
- **Background work:** carrier polling, email order ingestion and the Monday 7:00 report need scheduled or background execution. We need to decide whether that lives inside this service or in a separate worker in `services/`.
- **Real integration access:** which carrier APIs, WMS exports and ERP interfaces actually exist, with which credentials and test environments. No adapter should be designed against an assumed API.

---

## 9. Summary

| Decision | Choice |
|---|---|
| Pattern | Layered architecture (router → service → repository / integrations), organised as a modular monolith by business domain |
| Location | `services/trackflow-api/` in the existing monorepo |
| Framework | FastAPI, with one `APIRouter` per domain under `/api/v1` |
| Validation and contract | Pydantic schemas per domain; OpenAPI (`/docs`) as the frontend–backend contract |
| External systems | Adapters in `app/integrations/`, one per carrier, warehouse system and ERP |
| Environment | `uv` with `pyproject.toml` + `uv.lock` committed; `.venv/` and `.env` ignored |
| Frontend ↔ backend | Separate applications, HTTP + JSON, explicit CORS origins from environment variables, `VITE_API_BASE_URL` in the UIs, secrets only in the backend |
