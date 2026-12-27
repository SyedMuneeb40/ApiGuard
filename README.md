<div align="center">

# ApiGuard

### API health monitoring and asynchronous knowledge-document processing

**Observe your API endpoints, inspect check history, and turn project documents into embedding-backed chunks.**

| Runtime | API | Persistence | Background jobs |
| --- | --- | --- | --- |
| Node.js · Express | REST · JSON · cookie sessions | MongoDB · Cloudflare R2 | BullMQ · Redis |

</div>

---

## Contents

- [What ApiGuard does](#what-apiguard-does)
- [Use cases](#use-cases)
- [Architecture](#architecture)
- [Monitoring and document flows](#monitoring-and-document-flows)
- [Data model](#data-model)
- [API reference](#api-reference)
- [Security and operating limits](#security-and-operating-limits)
- [Setup](#setup)
- [Testing](#testing)
- [Project layout](#project-layout)
- [Current scope and production checklist](#current-scope-and-production-checklist)

## What ApiGuard does

ApiGuard is the backend for a project-oriented API monitoring application. A user creates a project, configures one or more monitors for its endpoints, and reviews each monitor's current state and recent check history. Monitors run immediately when created and then repeat on their configured interval.

The backend also accepts project documents, stores the originals in Cloudflare R2, and processes them asynchronously. A worker extracts text from PDF, DOCX, TXT, and Markdown files, splits the text into overlapping chunks, requests 768-dimensional embeddings from Gemini, and stores the text and vectors in MongoDB.

The repository includes a Next.js frontend and an Express API. `node server.js`
starts both servers; the frontend proxies same-origin `/api` requests to the API.

### Highlights

- Project and monitor management with per-user ownership checks.
- Scheduled and manual checks for `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` endpoints.
- Checks evaluate HTTP status, response time, and optional response shape.
- Configurable project authentication modes: API key, login/token, and session/cookie.
- Session-based user authentication and Redis-backed API rate limits.
- Asynchronous document processing with job retries and observable document status.
- Dashboard summary and owner-scoped incident management.
- Automatic incident creation, recovery resolution, and Gemini document-grounded remediation.
- Owner email alerts for new incidents, with recorded delivery state and retries after failures.

## Use cases

```mermaid
flowchart LR
    user(["User"])

    subgraph account["Account and access"]
        register(["Register"])
        signIn(["Log in"])
        session(["Use session-protected API"])
    end

    subgraph monitor["API monitoring"]
        project(["Create a project"])
        credentials(["Configure target authentication"])
        monitorSetup(["Create and schedule monitors"])
        execute(["Run scheduled or manual checks"])
        inspect(["Review state, history, and dashboard"])
    end

    subgraph documents["Project knowledge"]
        upload(["Upload project documents"])
        process(["Track processing status"])
        chunks(["Store extracted chunks and embeddings"])
    end

    user --> register
    user --> signIn
    signIn --> session
    session --> project
    project --> credentials
    credentials --> monitorSetup
    monitorSetup --> execute
    execute --> inspect
    session --> upload
    upload --> process
    process --> chunks
```

| Use case | Outcome |
| --- | --- |
| Watch an API | A recurring check compares the target response with the monitor's expectations and records a result. |
| Verify target credentials | A user can ask ApiGuard to test the project's configured authentication. |
| Investigate recent changes | A user can review a monitor's state, counters, last check time, and retained check history. |
| Prepare project knowledge | A user uploads a file and polls its status while a worker extracts and embeds its text. |
| Build a dashboard | The summary endpoint reports monitor totals and open incident counts for the signed-in user. |

## Architecture

The API process owns HTTP routes and initializes both background workers after MongoDB connects. Redis is shared by BullMQ and the rate-limit stores. MongoDB stores application records and embedding arrays; R2 stores uploaded source files.

```mermaid
flowchart TB
    browser["Browser or API client"]
    api["Express API<br/>/api"]
    session["Express session<br/>MongoDB session store"]
    mongo[("MongoDB<br/>users · projects · monitors<br/>checks · documents · chunks")]
    redis[("Redis<br/>BullMQ queues · schedules<br/>distributed rate limits")]
    monitorWorker["Monitor worker"]
    documentWorker["Document worker"]
    target["Configured target APIs"]
    r2["Cloudflare R2"]
    gemini["Gemini embedding API"]

    browser <-->|"HTTPS / JSON / session cookie"| api
    api --> session
    session --> mongo
    api <--> mongo
    api -->|"enqueue checks and document jobs"| redis
    redis --> monitorWorker
    redis --> documentWorker
    monitorWorker -->|"authenticated HTTP checks"| target
    monitorWorker -->|"persist state and history"| mongo
    documentWorker -->|"download source"| r2
    documentWorker -->|"extract and embed text"| gemini
    documentWorker -->|"persist chunks and vectors"| mongo
    api -->|"upload / signed download / delete"| r2
```

### Deployment view

```mermaid
flowchart LR
    subgraph app["ApiGuard application"]
        server["API server"]
        monitor["Monitor worker"]
        docs["Document worker"]
    end
    subgraph shared["Shared infrastructure"]
        db[("MongoDB")]
        cache[("Redis<br/>noeviction policy recommended")]
        storage["Cloudflare R2 bucket"]
    end
    external["Gemini API"]
    monitored["User-configured API endpoints"]
    client["Frontend / API client"]

    client <--> server
    server <--> db
    server <--> cache
    monitor <--> cache
    monitor <--> db
    monitor --> monitored
    docs <--> cache
    docs <--> db
    docs <--> storage
    docs --> external
    server <--> storage
```

**Runtime dependencies:** MongoDB and Redis are required by the server. Document processing additionally needs R2 credentials and a Gemini API key. Use the same Redis deployment for the API and workers; rate-limit counters are shared across instances using that Redis service.

## Monitoring and document flows

### Monitor lifecycle

```mermaid
sequenceDiagram
    actor User
    participant API as Express API
    participant DB as MongoDB
    participant Queue as BullMQ / Redis
    participant Worker as Monitor worker
    participant Target as Target API

    User->>API: Create monitor
    API->>DB: Validate project ownership and save monitor
    API->>Queue: Register recurring schedule and enqueue initial check
    API-->>User: Monitor record (pending)
    Queue->>Worker: Run scheduled check
    Worker->>DB: Load monitor and project
    Worker->>Target: Send configured request
    Target-->>Worker: HTTP response or network error
    Worker->>Worker: Compare status, latency, and response shape
    Worker->>DB: Save check, state, counters, and lastCheckedAt
    alt Check failed
        Worker->>DB: Create or update one open incident for the monitor
        Worker->>Gemini: Embed failure and rank project/monitor document chunks
        Worker->>Gemini: Generate diagnosis and remediation from relevant sources
        Worker->>DB: Save solution, cited document/chunk, or analysis error
    else Check passes after an incident
        Worker->>DB: Resolve the open incident
    end
    User->>API: Read monitor or check history
    API->>DB: Fetch user-owned data
    API-->>User: Current state and retained history
```

- A monitor defaults to a five-minute interval and is enqueued for an initial check when created.
- Changing its interval updates the recurring schedule and enqueues a check.
- Pausing marks the monitor as paused; the worker skips it. Resuming enqueues a new check.
- Every performed check stores its owning user and project, HTTP status when available, response time, pass/fail result, and failure details.
- The first failure opens one incident for the monitor. Repeated failures refresh it; a later successful check resolves it. Each new incident receives a Gemini solution.
- ApiGuard emails the project owner's account address once per incident. Failed SMTP delivery is recorded on the incident and retried on later failing checks; repeated failures do not send duplicate alerts after successful delivery.
- Incident analysis embeds the failure and ranks ready document chunks belonging to the same project (monitor-specific and project-wide documents). Gemini 3.8 Flash receives only the best matches; the incident stores cited document names, chunk IDs, similarity scores, and excerpts. If analysis fails, the incident remains available with `aiStatus: "failed"` and an `aiError`.
- Pass and fail counters track consecutive outcomes: the opposite counter resets after each result.
- Check records expire after **30 minutes** through a MongoDB TTL index.
- Optional cleanup settings can make a follow-up request to the target after a check. Configure this carefully; it can mutate target data.

### Document processing

```mermaid
sequenceDiagram
    actor User
    participant API as Express API
    participant R2 as Cloudflare R2
    participant DB as MongoDB
    participant Queue as BullMQ / Redis
    participant Worker as Document worker
    participant Gemini as Gemini

    User->>API: Upload multipart files
    API->>API: Validate file count, size, and MIME type
    API->>R2: Store source file
    API->>DB: Create document (processing)
    API->>Queue: Enqueue document ID
    API-->>User: Document record
    Queue->>Worker: Process job (up to 3 attempts)
    Worker->>DB: Load document
    Worker->>R2: Download source
    Worker->>Worker: Extract text and create chunks
    loop For each chunk
        Worker->>Gemini: Request 768-dimensional embedding
        Gemini-->>Worker: Embedding vector
    end
    Worker->>DB: Save chunks and mark document ready
    User->>API: Poll document status
    API-->>User: processing, ready, or failed
```

- Each upload request accepts at most **5 files**, up to **10 MB per file**.
- Supported extensions are PDF, DOCX, TXT, and MD. Text is split into chunks of about **1,000 characters** with **200 characters** of overlap.
- Jobs use three attempts with exponential backoff starting at five seconds.
- A failed job marks the document `failed` and records an error message; successful processing marks it `ready`.
- The vector values are stored in MongoDB `KnowledgeChunk` documents. **A semantic search or retrieval endpoint is not currently exposed.**

## Data model

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER ||--o{ MONITOR : owns
    PROJECT ||--o{ MONITOR : groups
    PROJECT ||--o{ DOCUMENT : contains
    MONITOR ||--o{ CHECK : records
    MONITOR ||--o{ INCIDENT : associated_with
    DOCUMENT ||--o{ KNOWLEDGE_CHUNK : produces

    USER {
        ObjectId id
        string username
        string email
        string passwordHash
        string role
    }
    PROJECT {
        ObjectId id
        ObjectId userId
        string name
        string baseUrl
        string auth
        boolean isPaused
    }
    MONITOR {
        ObjectId id
        ObjectId projectId
        string name
        string method
        string path
        number expectedStatus
        number intervalMinutes
        string state
    }
    CHECK {
        ObjectId id
        ObjectId userId
        ObjectId projectId
        ObjectId monitorId
        boolean passed
        number httpStatus
        number responseTime
        array failures
    }
    INCIDENT {
        ObjectId id
        ObjectId userId
        ObjectId projectId
        ObjectId monitorId
        ObjectId checkId
        string status
        array failures
        string aiExplanation
        array aiSolution
        array aiSource
    }
    DOCUMENT {
        ObjectId id
        ObjectId projectId
        string fileName
        string fileType
        string status
    }
    KNOWLEDGE_CHUNK {
        ObjectId id
        ObjectId documentId
        string text
        array embeddings
    }
```

| Model | Purpose |
| --- | --- |
| `User` | Account credentials and role. Passwords are persisted as bcrypt hashes. |
| `Project` | User-owned API grouping, base URL, pause state, and authentication-mode data. |
| `Monitor` | Request configuration, expected response, schedule, current state, and consecutive result counters. |
| `Check` | One monitor execution, outcome, and owning user/project. Records expire after 30 minutes. |
| `Incident` | One open incident per monitor, lifecycle status, failure details, AI solution/source chunks, and email delivery status. |
| `Document` | R2 object metadata and the `processing`, `ready`, or `failed` processing state. |
| `KnowledgeChunk` | Extracted document text and its 768-dimensional embedding array. |

Deleting a project or monitor also removes associated scheduled work and dependent check, incident, document, and chunk records. Source files are removed from R2 as part of the related deletion flow.

## API reference

**Base path:** `/api`

**Content types:** JSON for regular requests; `multipart/form-data` for document uploads.

### Access and session behavior

| Access | Endpoints |
| --- | --- |
| Public | `GET /health`, `POST /auth/register`, `POST /auth/login`, `POST /auth/change-password` |
| Session cookie | `POST /auth/logout`, `GET /auth/me` |
| Authenticated session | Projects, monitors, documents, incidents, and dashboard endpoints |

Login establishes the `sid` cookie. Browser clients should send requests with credentials enabled (for example, `credentials: "include"` in `fetch`). The cookie is `HttpOnly`, uses `SameSite=Lax`, and is marked `Secure` in production. Password changes verify the submitted email and current password.

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Health-check response; excluded from the global rate limit. |
| `POST` | `/auth/register` | Create an account with `username`, `email`, `password`, and `repeatPassword`. |
| `POST` | `/auth/login` | Authenticate with `email` and `password`, then establish a session. |
| `POST` | `/auth/logout` | Destroy the current session. |
| `POST` | `/auth/change-password` | Verify `email` and `oldPassword`, then apply `newPassword`. |
| `GET` | `/auth/me` | Return the current session user. |

Registration requires a username of 3–50 characters and a password of at least 6 characters. The email must be valid and account identifiers must be unique.

### Projects

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/projects` | List the signed-in user's projects. |
| `POST` | `/projects` | Create a project. |
| `GET` | `/projects/:projectId` | Read a project. |
| `PUT` | `/projects/:projectId` | Update project fields. |
| `PATCH` | `/projects/:projectId` | Set project `isPaused` to a boolean. |
| `POST` | `/projects/:projectId/test-auth` | Test the configured target authentication. |
| `DELETE` | `/projects/:projectId` | Delete a project and its associated resources. |

Project creation requires `name`, `baseUrl`, and `auth`. The accepted authentication modes are `apiKey`, `login`, and `session`. Target credentials are encrypted before persistence.

An API-key project also requires `headerName`, `encryptedToken`, and `testApiUrl`. Despite the request field name, provide the token value; the backend encrypts it before storing it.

Both `login` and `session` modes require `loginUrl`, the username and password values (`usernameField`, `passwordField`), and the target request's username/password property names (`usernameKey`, `passwordKey`). Login mode additionally requires `tokenPath`; session mode requires `cookieName`.

Example login-mode project body:

```json
{
  "name": "Protected API",
  "baseUrl": "https://api.example.com",
  "auth": "login",
  "loginUrl": "/auth/login",
  "usernameField": "monitor@example.com",
  "passwordField": "replace-with-target-password",
  "usernameKey": "email",
  "passwordKey": "password",
  "tokenPath": "data.accessToken"
}
```

Supported `tokenPath` values are `token`, `accessToken`, `data.token`, `data.accessToken`, and `user.auth.jwt`. The values of `usernameKey` and `passwordKey` are the JSON property names expected by the target's login endpoint.

### Monitors

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/projects/:projectId/monitors` | List monitors for a project. |
| `POST` | `/projects/:projectId/monitors` | Create a monitor and schedule its first check. |
| `GET` | `/monitors/:id` | Read a monitor. |
| `PATCH` | `/monitors/:id` | Update monitor fields. |
| `PATCH` | `/monitors/:id/pause` | Toggle the monitor's pause state. |
| `POST` | `/monitors/:id/check` | Run an immediate manual check. |
| `GET` | `/monitors/:id/checks?page=1&limit=10` | Read paginated check history. |
| `DELETE` | `/monitors/:id` | Delete a monitor and its associated data. |

Monitor creation requires `name`, `method`, and `path`. The project ID comes from the URL. Optional fields include:

| Field | Behavior |
| --- | --- |
| `expectedStatus` | Expected HTTP status; defaults to `200`; valid range `100–599`. |
| `maxResponseTime` | Maximum allowed response time in milliseconds; defaults to `5000`. |
| `intervalMinutes` | Positive integer schedule interval; defaults to `5`. |
| `useAuth` | Use the project's authentication; defaults to `true`. |
| `body` | Request body string for the configured method. |
| `encryptedHeaders` | Encrypted custom-header configuration. |
| `sampleResponse` | Optional JSON response sample used to compare response shape. |
| `idPath`, `cleanUp` | Optional ID extraction and follow-up cleanup request configuration. |

Supported monitor methods are `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`. Check-history pagination defaults to page `1` and limit `10`; the maximum limit is `100`.

Example:

```json
{
  "name": "Health endpoint",
  "method": "GET",
  "path": "/health",
  "useAuth": false,
  "expectedStatus": 200,
  "maxResponseTime": 1500,
  "intervalMinutes": 5,
  "sampleResponse": "{\"status\":\"ok\"}"
}
```

### Documents

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/documents/:projectId` | Upload up to five files as multipart fields named `files`. Optional `monitorId` query associates files with a monitor. |
| `GET` | `/documents/:projectId/documents` | Return signed download URLs for project documents. Optional `monitorId` query filters by monitor. |
| `GET` | `/documents/:projectId/:documentId/status` | Read the document's processing status and error, if any. |
| `DELETE` | `/documents/:projectId/:documentId` | Delete the source file and associated chunks. Optional `monitorId` scopes the document to a monitor. |

Successful upload responses return document records immediately; processing continues in the background. Signed download URLs expire after **one hour**.

### Incidents and dashboard

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/incidents?status=open&projectId=:projectId&monitorId=:monitorId` | List incidents with optional status, project, and monitor filters. |
| `GET` | `/incidents/:id` | Read one incident owned by the signed-in user. |
| `PATCH` | `/incidents/:id` | Set incident status to `open`, `resolved`, or `ignored`. |
| `DELETE` | `/incidents/:id` | Delete one incident owned by the signed-in user. |
| `GET` | `/dashboard/summary` | Count total, healthy, down, paused monitors, and open incidents. |

Incidents are created automatically by a failed check, not by a client request. Repeated failures update the open incident; a successful check resolves it. The API returns the generated explanation, ordered solution steps, `aiStatus`, and cited source chunks. Analysis failures are explicitly recorded in `aiError` and do not discard the incident or check.

### Request and response examples

Register:

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "username": "alex",
  "email": "alex@example.com",
  "password": "replace-this-password",
  "repeatPassword": "replace-this-password"
}
```

Login:

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "alex@example.com",
  "password": "replace-this-password"
}
```

Most successful responses use:

```json
{
  "success": true,
  "message": "Request completed",
  "data": {}
}
```

Document endpoints currently use a `status: "success"` field instead of `success: true`. Errors use:

```json
{
  "success": false,
  "message": "A helpful error message"
}
```

| HTTP status | Meaning |
| --- | --- |
| `200` | Request completed. |
| `201` | Resource created. |
| `400` | Invalid request data. |
| `401` | Invalid credentials or missing authentication. |
| `403` | Authenticated user does not own the requested resource. |
| `404` | Resource not found. |
| `409` | Conflict, such as deleting a document while it is actively processing. |
| `413` | Upload exceeds the configured file-size limit. |
| `429` | Rate limit exceeded. |
| `500` | Unexpected server error. |

## Security and operating limits

### Rate limits

Rate limits are keyed by client IP and stored in Redis. All `/api` routes except `/api/health` share the global limit; selected routes also have stricter route-specific limits. Successful login responses do not consume the failed-login allowance.

| Operation | Limit |
| --- | --- |
| API requests | 300 per 15 minutes |
| Failed login attempts | 5 per 15 minutes |
| Registration attempts | 10 per hour |
| Password-change attempts | 5 per 15 minutes |
| Project authentication tests | 10 per 15 minutes |
| Manual monitor checks | 30 per minute |
| Document upload requests | 10 per hour |

Configure Redis with the `noeviction` max-memory policy so counters are not evicted before their windows expire. Behind a reverse proxy, configure Express to trust only the actual proxy hop(s); do not trust arbitrary forwarded IP headers.

### Security notes

- User passwords use bcrypt; target project credentials are encrypted with `CRYPTR_SECRET`.
- Project, monitor, document, and incident reads are scoped to the signed-in user's ownership.
- Session cookies are `HttpOnly`; production cookies use `Secure`.
- Keep `.env` out of source control and use unique, high-entropy session and encryption secrets.
- Target URLs and uploaded files are user-controlled inputs. Dedicated outbound network/SSRF protections are not implemented; restrict access to trusted target APIs and do not expose the service to untrusted users without additional controls.
- CSRF protections are not implemented. Review the authentication and deployment model before exposing cookie-authenticated APIs publicly.
- Do not commit test credentials, API keys, R2 credentials, or Gemini keys.

## Setup

### Requirements

- Node.js and npm compatible with the installed dependencies.
- MongoDB.
- Redis (BullMQ emits a warning unless its eviction policy is `noeviction`).
- Cloudflare R2 bucket and credentials for document storage.
- Gemini API key for document embeddings.

### Install

```bash
git clone <your-repository-url>
cd ApiGuard
npm ci
```

Copy `.env.example` to `.env` and replace the placeholders with values for your environment. The `.env` file is ignored by Git.

PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

### Configure environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No | HTTP port; defaults to `3030`. |
| `FRONTEND_PORT` | No | Next.js port; defaults to the port in `FRONTEND_URL`, or `3000`. |
| `FRONTEND_HOST` | No | Frontend bind address; defaults to `0.0.0.0`. |
| `NODE_ENV` | No | Set to `production` to enable secure session cookies. |
| `FRONTEND_URL` | Recommended | Browser-visible frontend origin allowed by CORS; defaults to `http://localhost:3000`. |
| `BACKEND_URL` | No | API origin used by the Next.js `/api` proxy; defaults to `http://127.0.0.1:$PORT`. |
| `MONGOURI` | Yes | MongoDB connection URI; also used for session storage. |
| `REDIS_URL` | Yes | Redis connection used by BullMQ and rate limiting. |
| `SESSION_SECRET` | Yes | Signs the browser session cookie; use a long random value. |
| `CRYPTR_SECRET` | Yes | Encrypts project authentication secrets. Keep stable to decrypt existing credentials. |
| `GEMINI_API_KEY` | Yes for document processing and incident solutions | Gemini API key used for embeddings and Gemini 3.8 Flash incident analysis. |
| `EMAIL_HOST` | Yes for incident email alerts | SMTP server hostname; Gmail uses `smtp.gmail.com`. |
| `EMAIL_PORT` | Yes for incident email alerts | SMTP port; `465` uses TLS, other ports use STARTTLS. |
| `USER_GMAIL` | Yes for incident email alerts | Authenticated sender address. |
| `APP_PASSWORD` | Yes for incident email alerts | SMTP app password; for Gmail, use an app password rather than the account password. |
| `R2_ENDPOINT` | Yes for document storage | Cloudflare account R2 endpoint. |
| `R2_ACCESS_KEY_ID` | Yes for document storage | R2 access key. |
| `R2_SECRET_ACCESS_KEY` | Yes for document storage | R2 secret key. |
| `R2_BUCKET_NAME` | Yes for document storage | Existing R2 bucket name. |

The root server loads `.env`, connects to MongoDB, starts both workers and the API,
then starts Next.js. Install dependencies in both the repository root and
`frontend` before launch. No separate worker process is required for local
development.

### Start the application

```bash
npm ci
npm ci --prefix frontend
node server.js
```

Open the frontend at `http://localhost:3000` by default. The API health endpoint
is available at `http://localhost:3030/api/health`; the API base path is `/api`.
For production, set the same `BACKEND_URL` used at runtime before building the
frontend, then run `npm run build --prefix frontend`. In PowerShell, set
`$env:NODE_ENV="production"` and run `node server.js`.

For browser clients, configure the frontend origin in `FRONTEND_URL` and send cookie credentials on requests. For production, terminate HTTPS at a trusted proxy, configure proxy trust explicitly in Express, secure MongoDB/Redis/R2 access, and use Redis `noeviction`.

## Testing

Run the project's Node.js test suite:

```bash
npm test
```

### Latest verification

| Check | Result |
| --- | ---: |
| Backend automated tests | 10 passed, 0 failed |
| Frontend production build | Passed; 12 of 12 pages generated |
| Root dependency audit | 0 vulnerabilities |
| Frontend dependency audit | 0 vulnerabilities |
| Responsive browser screenshots | 2 viewports checked (desktop 1280 × 800, mobile 390 × 844) |

The current tests cover monitor response evaluation, incident vector ranking and solution validation, safe incident-email rendering, document chunking and unsupported file types, and conversion of an R2 response body into a buffer. Tests requiring live MongoDB, Redis, R2, SMTP, or Gemini credentials are not part of the default test suite.

### Screenshots

Desktop homepage:

![ApiGuard desktop homepage](frontend/public/screenshots/apiguard-desktop.png)

Mobile dashboard and navigation:

![ApiGuard mobile dashboard](frontend/public/screenshots/apiguard-mobile.png)

For an end-to-end smoke test after starting the services:

1. Request `GET /api/health`.
2. Register and log in; retain the returned `sid` cookie.
3. Create a project and an unauthenticated monitor for a test endpoint you control.
4. Read the monitor and its check history. If a check fails, read `/api/incidents?monitorId=:monitorId` and verify its solution and `aiSource`; after a later successful check, verify the incident is resolved.
5. Upload a small supported document and poll its status until `ready` or `failed`.
6. Delete the test monitor/project and confirm their associated resources are removed.

Only monitor systems you own or are authorized to test. Use synthetic data and disposable credentials for integration checks.

## Project layout

```text
.
├── app.js
├── server.js
├── cloudflareTest.js     # Optional R2 bucket connectivity check
├── server/
│   ├── collection/       # Mongoose models
│   ├── config/           # Environment, MongoDB, Redis, Gemini configuration
│   ├── controller/       # HTTP request handlers
│   ├── middleware/       # Authentication, uploads, rate limits, errors
│   ├── queue/            # BullMQ queue definitions
│   ├── routes/           # REST route registration
│   ├── service/          # Monitoring, projects, documents, embeddings
│   ├── utils/            # Shared validation and processing helpers
│   └── worker/           # Monitor and document workers
├── test/                 # Node.js test suite
├── .env.example          # Safe environment template
├── package.json
└── README.md
```

## Current scope and production checklist

### Implemented

- Session-based user registration, login, logout, and password change.
- User-owned project and monitor CRUD operations.
- Recurring and manual monitor checks with result history.
- R2 document upload, download URL generation, deletion, and asynchronous processing.
- Gemini embedding generation and MongoDB chunk persistence.
- Incident read, update, and delete APIs scoped to the signed-in owner, plus dashboard summary.
- Automatic monitor incident lifecycle and document-grounded Gemini remediation.
- Redis-backed global and route-specific rate limits.

### Not currently implemented

- Frontend application.
- Push notifications or email delivery for new incidents.
- Dedicated outbound SSRF/network policy and CSRF protection.
- Production deployment manifests or infrastructure provisioning.

### Before production

- [ ] Set strong, unique `SESSION_SECRET` and `CRYPTR_SECRET` values and store them in a secret manager.
- [ ] Configure Redis with `noeviction` and validate its availability/monitoring.
- [ ] Set exact CORS origin(s), HTTPS, and trusted proxy hops.
- [ ] Restrict monitor targets to authorized systems and add SSRF/network egress controls.
- [ ] Decide and implement a CSRF strategy for browser session requests.
- [ ] Add integration tests for MongoDB, Redis queues, R2, and Gemini.
- [ ] Define backup, retention, logging, alerting, and deployment procedures.
- [ ] Add a license before distributing the project publicly.

## Contributing

1. Create a focused branch.
2. Keep changes consistent with the existing JavaScript and service/controller patterns.
3. Add or update tests for behavior changes.
4. Run `npm test` and review `git diff --check`.
5. Document API or configuration changes in this README and `.env.example`.

---

<div align="center">

**ApiGuard** · Observe. Understand. Improve.

</div>
