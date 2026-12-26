<div align="center">

# 🛡️ ApiGuard

### API Monitoring · Queued Document Processing · Gemini Embeddings

<p>
  <img src="https://img.shields.io/badge/Status-Project%20Documentation-6C5CE7?style=for-the-badge" alt="Project documentation">
  <img src="https://img.shields.io/badge/Architecture-Event--Driven-0984E3?style=for-the-badge" alt="Event driven architecture">
  <img src="https://img.shields.io/badge/AI-Gemini%20Embeddings-00B894?style=for-the-badge" alt="Gemini embeddings">
</p>

<p>
  <strong>Monitor APIs and process operational documents.</strong>
</p>

<p>
  <a href="#-overview">Overview</a> ·
  <a href="#-key-capabilities">Capabilities</a> ·
  <a href="#-system-architecture">Architecture</a> ·
  <a href="#-api-reference">API Reference</a> ·
  <a href="#-security">Security</a> ·
  <a href="#-screenshots">Screenshots</a>
</p>

<!-- Add your project logo here -->
<!-- <img src="./docs/images/apiguard-logo.png" alt="ApiGuard Logo" width="220"> -->

</div>

---

## 🌐 Live Demo

| Resource             | Link                    |
| -------------------- | ----------------------- |
| **Live Application** | `ADD_LIVE_APP_URL_HERE` |
| **Backend API**      | `ADD_API_URL_HERE`      |
| **API Base Path**    | `/api`                  |

> Replace the placeholders above when the application is deployed.

---

## 📌 Overview

**ApiGuard** is an API monitoring and knowledge-document backend designed to help developers keep track of external and internal API services.

Users can organize endpoints into projects, configure authentication, define response expectations, and schedule automated health checks. Each check updates monitor state and history. Document uploads are stored in R2, processed by a background worker, and persisted as text chunks with embeddings.

The backend uses Express, MongoDB, BullMQ with Redis, Cloudflare R2 document storage, and Gemini embeddings. Incident listing and dashboard APIs are present; automatic incident creation, RAG retrieval, AI incident analysis, and email notifications are not implemented yet.

### 🎯 The Problem It Solves

- API failures can go unnoticed until users report them.
- Manually checking multiple endpoints is time-consuming.
- A failed status code alone often does not explain the underlying issue.
- Troubleshooting is slower when API documentation and operational notes are scattered.
- Teams need clear failure and recovery notifications.

### 💡 The ApiGuard Approach

1. Group APIs into manageable projects.
2. Configure endpoints and their authentication requirements.
3. Run scheduled health checks in the background.
4. Compare responses against expected status, response time, and optional structure.
5. Persist check history and current monitor state.
6. Process PDF, DOCX, TXT, and Markdown documents into embedding chunks.

---

## ✨ Key Capabilities

<table>
  <tr>
    <td width="50%">
      <h3>📡 Automated API Monitoring</h3>
      Monitor configured endpoints on a recurring schedule, with a default interval of five minutes.
    </td>
    <td width="50%">
      <h3>🧩 Project-Based Organization</h3>
      Group endpoints under projects with a shared base URL and project-level authentication settings.
    </td>
  </tr>
  <tr>
    <td>
      <h3>🔐 Authentication Support</h3>
      Configure API-key, bearer-token login, and session-login authentication flows.
    </td>
    <td>
      <h3>🧪 Response Validation</h3>
      Compare response fields and data types against a saved response structure.
    </td>
  </tr>
  <tr>
    <td>
      <h3>🤖 Incident APIs</h3>
      List incidents and retrieve dashboard summaries; automatic incident creation and AI analysis are not implemented.
    </td>
    <td>
      <h3>📚 Document Embeddings</h3>
      Upload PDF, DOCX, TXT, and Markdown files for parsing, chunking, and embedding.
    </td>
  </tr>
  <tr>
    <td>
      <h3>📨 Document Processing</h3>
      Track document processing through `processing`, `ready`, and `failed` states.
    </td>
    <td>
      <h3>📈 Monitoring Dashboard</h3>
      View total, healthy, down, paused, and open-incident counts from a dashboard summary.
    </td>
  </tr>
</table>

---

## 🧰 Technology Stack

> The following technologies are identified in the project specification. Add exact library versions and deployment providers when they are finalized.

| Area                  | Technology                           |
| --------------------- | ------------------------------------ |
| Frontend              | Not included in this repository     |
| Backend               | Node.js, Express.js                  |
| Database              | MongoDB                              |
| Background processing | Background jobs / worker             |
| Messaging             | BullMQ with Redis                    |
| Embedding model       | Gemini `gemini-embedding-001`        |
| Document storage      | Cloudflare R2                        |
| Vector representation | 768-dimensional embeddings           |
| API format            | REST, JSON                           |
| File ingestion        | PDF, DOCX, TXT, Markdown             |

### Stack at a Glance

<p>
  <img src="https://img.shields.io/badge/Node.js-Runtime-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-Backend-000000?style=flat-square&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/Redis-BullMQ%20Queues-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis and BullMQ">
  <img src="https://img.shields.io/badge/Gemini-Embeddings-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini embeddings">
</p>

---

## 🏗️ System Architecture

ApiGuard separates user-facing API operations from scheduled monitoring and document-processing workloads. The application API handles authentication and user requests, while background workers perform recurring checks and asynchronous processing.

### High-Level Architecture

```mermaid
flowchart TB
    U["👤 User"] --> FE["Separate Frontend"]
    FE <-->|"HTTPS / JSON"| API["Express REST API<br/>/api"]

    API --> AUTH["Authentication &<br/>Session / Cookie"]
    API --> DB[("MongoDB")]
    API --> DOC["Document Upload<br/>& Processing Request"]

    DOC --> MQ["BullMQ / Redis"]
    MQ --> DW["Document Processing Worker"]
    DW --> PARSE["Parse · Chunk · Embed"]
    PARSE --> KB[("Knowledge Chunks<br/>768-D Embeddings")]

    SCHED["Scheduled Monitoring<br/>Every 5 Minutes"] --> MW["Monitoring Worker"]
    MW --> DB
    MW --> TARGET["Configured Target APIs"]
    TARGET --> MW
    MW --> VALIDATE["Status & Response<br/>Validation"]
    VALIDATE --> DB

```

### Main Components

| Component          | Responsibility                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Frontend           | Not included in this repository; the documented API can be used to build one.                                |
| Express API        | Exposes REST endpoints, validates requests, enforces authentication, and applies ownership checks.           |
| MongoDB            | Stores users, projects, monitors, checks, incidents, documents, and knowledge chunks.                        |
| Monitoring worker  | Executes scheduled API checks, validates responses, updates monitor state, and stores check history.         |
| BullMQ / Redis     | Runs recurring monitor checks and asynchronous document-processing jobs.                                      |
| Document worker    | Processes uploaded knowledge files and prepares searchable chunks and embeddings.                            |
| Gemini             | Generates 768-dimensional embeddings for extracted document chunks.                                          |
| Cloudflare R2      | Stores source files uploaded through the documents API.                                                       |

### 🔄 Monitoring Workflow

```mermaid
flowchart TD
    A["Monitoring schedule triggers"] --> B["Load active monitor"]
    B --> C["Resolve project authentication"]
    C --> D["Call configured API"]
    D --> E["Check HTTP status & response"]
    E --> F{"Validation passed?"}
    F -->|Yes| G["Save successful check"]
    F -->|No| H["Save failed check"]
    G --> I["Set healthy; increment pass count"]
    H --> J["Set down; increment failure count"]
    I --> K["Persist check history"]
    J --> K
```

### 📚 Knowledge Document Processing Flow

```mermaid
flowchart TD
    A["User uploads PDF / DOCX / TXT / MD"] --> B["Validate file type & size"]
    B --> C["Store source in Cloudflare R2"]
    C --> D["Create document record and queue job"]
    D --> E["Document worker downloads file"]
    E --> F["Extract text and split into chunks"]
    F --> G["Generate 768-dimensional Gemini embeddings"]
    G --> H[("Store KnowledgeChunk records in MongoDB")]
```

---

## 🧠 Core Domain Model

ApiGuard's data model is organized around ownership, projects, API monitors, monitoring history, incident records, and knowledge documents.

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER ||--o{ MONITOR : owns
    USER ||--o{ INCIDENT : owns
    USER ||--o{ DOCUMENT : uploads
    PROJECT ||--o{ MONITOR : contains
    PROJECT ||--o{ DOCUMENT : groups
    MONITOR ||--o{ CHECK : records
    MONITOR ||--o{ INCIDENT : generates
    DOCUMENT ||--o{ KNOWLEDGE_CHUNK : produces

    USER {
        ObjectId _id
        string name
        string email
        string passwordHash
    }
    PROJECT {
        ObjectId _id
        ObjectId userId
        string name
        string baseUrl
        boolean isPaused
        object auth
    }
    MONITOR {
        ObjectId _id
        ObjectId userId
        ObjectId projectId
        string name
        string method
        string path
        number expectedStatus
        number maxResponseTime
        string state
    }
    CHECK {
        ObjectId _id
        ObjectId monitorId
        boolean passed
        number httpStatus "nullable for network failures"
        number responseTime
        array failures
        date createdAt
    }
    INCIDENT {
        ObjectId _id
        ObjectId userId
        ObjectId monitorId
        string status
        array failures
        string aiExplanation
        array aiSolution
        array aiSources
    }
    DOCUMENT {
        ObjectId _id
        ObjectId userId
        ObjectId projectId
        ObjectId monitorId
        string fileName
        string fileType
        string status
    }
    KNOWLEDGE_CHUNK {
        ObjectId _id
        ObjectId documentId
        string projectId
        string monitorId
        string source
        string text
        array embeddings
    }
```

### Collections

| Collection       | Purpose                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| `User`           | User account and login information.                                                                 |
| `Project`        | API grouping, base URL, pause state, and authentication configuration.                              |
| `Monitor`        | Endpoint configuration, expected response, check interval, and current state.                       |
| `Check`          | Individual monitoring result and failure details.                                                   |
| `Incident`       | Incident status, failure information, AI explanation, suggested fixes, and notification timestamps. |
| `Document`       | Uploaded knowledge-file metadata and processing status.                                             |
| `KnowledgeChunk` | Extracted text chunks and their 768-dimensional embeddings.                                         |

### Monitor State Rules

| Condition                         | Result                              |
| --------------------------------- | ----------------------------------- |
| New monitor                       | `pending`                           |
| Failed check                      | `down`                              |
| Successful check                  | `healthy`                           |
| Monitor manually paused           | `isPaused = true`                   |
| Pass/fail counter                  | Opposite counter resets to zero     |

**Check history retention:** Check records use a `createdAt` TTL index and expire after 30 minutes.

---

## 🔐 Authentication & Security

Security is applied at the API boundary and throughout data access.

- **Session-based authentication:** Login establishes a cookie-based authenticated session.
- **Password protection:** Passwords are stored as hashes, never as plain text.
- **Ownership enforcement:** Project and monitor operations use the authenticated session's user ID.
- **Credential encryption:** Project authentication secrets are encrypted before being stored.
- **Input validation:** Monitor and incident request parameters are validated by the API.

> Rate limiting, CSRF protection, and outbound URL/SSRF controls are not implemented. Production deployments should add these controls, use HTTPS, secure cookie settings, and restrict access to infrastructure services.

---

## 🔑 Project Authentication Modes

Authentication can be configured at the project level and reused by its monitors.

| Mode           | Configuration                                                  |
| -------------- | -------------------------------------------------------------- |
| `apiKey` | Uses a configured header name and API key secret. |
| `login`  | Calls a login endpoint and extracts a token using `tokenPath`. |
| `session` | Uses a login endpoint and session/cookie-based authentication. |

Monitors can set `useAuth: false` to skip project authentication. Credentials are stored in encrypted form. The configured API-key header must be one of the supported values in the project model.

---

## 📡 API Reference

**Base path:** `/api`

All endpoints require authentication except health, registration, and login. JSON is used for request and response bodies, except file uploads, which use `multipart/form-data`.

### Standard Response Format

**Success**

```json
{
  "success": true,
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Name is required"
}
```

### Authentication

| Method | Endpoint         | Description                                  |
| ------ | ---------------- | -------------------------------------------- |
| `POST` | `/auth/register` | Create an account.                           |
| `POST` | `/auth/login`    | Authenticate and establish a session cookie. |
| `POST` | `/auth/logout`   | End the current session.                     |
| `POST` | `/auth/change-password` | Change a password using email and current password. |
| `GET`  | `/auth/me`       | Return the authenticated user or `401`.      |

### Projects

| Method   | Endpoint                  | Description                               |
| -------- | ------------------------- | ----------------------------------------- |
| `GET`    | `/projects`               | List the user's projects.                 |
| `POST`   | `/projects`               | Create a project.                         |
| `GET`    | `/projects/:id`           | Get project details.                      |
| `PUT`    | `/projects/:id`           | Update project fields.                    |
| `PATCH`  | `/projects/:id`           | Set project pause state with `isPaused`.  |
| `POST`   | `/projects/:id/test-auth` | Test project authentication.              |
| `DELETE` | `/projects/:id`           | Delete a project and its associated data. |

### Monitors

| Method   | Endpoint                        | Description                       |
| -------- | ------------------------------- | --------------------------------- |
| `GET`    | `/projects/:projectId/monitors` | List a project's monitors.        |
| `POST`   | `/projects/:projectId/monitors` | Add a monitor.                    |
| `GET`    | `/monitors/:id`                 | Get monitor details.              |
| `PATCH`  | `/monitors/:id`                 | Update monitor configuration.     |
| `PATCH`  | `/monitors/:id/pause`           | Pause or resume a monitor.        |
| `POST`   | `/monitors/:id/check`           | Trigger a manual check.           |
| `GET`    | `/monitors/:id/checks?page=1`   | Retrieve paginated check history. |
| `DELETE` | `/monitors/:id`                 | Delete a monitor.                 |

### Incidents & Dashboard

| Method | Endpoint                            | Description                                                             |
| ------ | ----------------------------------- | ----------------------------------------------------------------------- |
| `GET`  | `/incidents?status=open&projectId=` | List incidents with optional filters.                                   |
| `GET`  | `/incidents/:id`                    | Get a stored incident record.                                             |
| `GET`  | `/dashboard/summary`                | Get total, healthy, down, paused, and open-incident counts.             |

> These are read-only endpoints. Monitor failures do not currently create or resolve incidents.

### Documents

| Method   | Endpoint                         | Description                                   |
| -------- | -------------------------------- | --------------------------------------------- |
| `POST`   | `/documents/:projectId`                 | Upload up to five files as multipart `files` fields. |
| `GET`    | `/documents/:projectId/documents`       | Return signed download URLs for project files. |
| `GET`    | `/documents/:projectId/:documentId/status` | Read processing state and any processing error. |
| `DELETE` | `/documents/:projectId/:documentId`     | Delete a document and its chunks; optional `monitorId` query. |

### Request Headers

| Header                           | Usage                                                       |
| -------------------------------- | ----------------------------------------------------------- |
| `Content-Type: application/json` | JSON request bodies.                                        |
| `Cookie`                         | Browser-managed authenticated session cookie.               |
| `Origin`                         | Browser origin allowed by the configured CORS origin.       |

### HTTP Status Codes

| Status | Meaning                                             |
| ------ | --------------------------------------------------- |
| `200`  | Successful request.                                 |
| `201`  | Resource created.                                   |
| `400`  | Invalid input.                                      |
| `401`  | Authentication required or invalid.                 |
| `403`  | Resource access is forbidden.                       |
| `404`  | Resource not found or not owned by the user.        |
| `413`  | File too large.                                     |
| `500`  | Internal server error.                              |

---

## 📂 Document Processing Limits

| Rule                        | Limit                           |
| --------------------------- | ------------------------------- |
| Supported formats           | PDF, DOCX, TXT, MD              |
| Files per upload request    | Up to 5                         |
| Maximum file size           | 10 MB per file                  |
| Initial response            | `201 Created`                   |
| Processing states           | `processing`, `ready`, `failed` |

---

## ⚙️ Monitoring Behaviour

- Default scheduled interval: **5 minutes**.
- Monitors support `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`.
- The scheduler uses each monitor's `intervalMinutes`; the default is five minutes.
- A check evaluates the expected HTTP status, maximum response time, and optional response structure.
- Each completed check updates the monitor state and is stored in check history; pass/fail counts reset on the opposite result.
- Paused monitors are skipped by the worker. Manual checks are not rate-limited.
- Deleting a monitor removes its checks, incidents, scheduled job, and monitor-scoped documents.
- Monitor failures currently do not create or resolve incidents automatically.

---

## 🖼️ Screenshots

Add your actual application screenshots to `docs/images/` and update the paths below. These are intentionally left as image placeholders.

| Screen              | Image placeholder                    |
| ------------------- | ------------------------------------ |
| Dashboard           | `./docs/images/dashboard.png`        |
| Projects            | `./docs/images/projects.png`         |
| Monitor details     | `./docs/images/monitor-details.png`  |
| Incident details    | `./docs/images/incident-details.png` |
| Knowledge documents | `./docs/images/documents.png`        |

<!--
Example:
<p align="center">
  <img src="./docs/images/dashboard.png" alt="ApiGuard Dashboard" width="90%">
</p>
-->

---

## 🚀 Getting Started

This repository contains the Node.js backend only. The API server starts both BullMQ workers; no separate worker command is needed.

### Prerequisites

- Node.js 20 or newer
- npm
- MongoDB
- Redis configured with the `noeviction` max-memory policy (BullMQ warns when Redis uses an eviction policy)
- Cloudflare R2 bucket and credentials
- Gemini API key for document embeddings

### Installation

```bash
# Clone the repository
git clone YOUR_REPOSITORY_URL

# Move into the project directory
cd ApiGuard

npm install
```

### Environment Variables

Create a `.env` file in the repository root. Do not commit real credentials.

```env
PORT=3030
NODE_ENV=development
MONGOURI=mongodb://localhost:27017/apiguard
REDIS_URL=redis://localhost:6379
SESSION_SECRET=replace-with-a-long-random-secret
FRONTEND_URL=http://localhost:5173
CRYPTR_SECRET=replace-with-a-long-random-secret
GEMINI_API_KEY=your-gemini-api-key
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=your-r2-access-key
R2_SECRET_ACCESS_KEY=your-r2-secret-key
R2_BUCKET_NAME=your-r2-bucket
```

### Run Locally

```bash
npm start
```

Run the focused test suite with `npm test`. The frontend is a separate project and is not started by this repository.

---

## 🗺️ Roadmap

The following items are potential areas for future development, not claims about currently implemented functionality.

- [ ] Finalize production deployment and public demo.
- [ ] Add automated test coverage for API, worker, and incident workflows.
- [ ] Add operational metrics and worker observability.
- [ ] Implement automatic incident lifecycle, knowledge retrieval, and notification workflows.
- [ ] Add team collaboration and role-based access if required.

---

## 🧪 Quality & Engineering Principles

- Validate all incoming data on the backend.
- Keep user ownership checks server-side.
- Keep credentials encrypted and out of API responses.
- Separate request/response handling from background processing.
- Keep monitor check history bounded through TTL retention.
- Treat user-provided URLs and uploaded files as untrusted input.

---

## 🤝 Contributing

Contributions, suggestions, and issue reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Keep changes focused and documented.
4. Add or update tests where applicable.
5. Open a pull request with a clear description of the change.

---

## 👨‍💻 Developed By

<div align="center">

### **SMA STUDIO**

_Smart Modern Architecture_

**Building modern software experiences with scalable engineering and intelligent automation.**

</div>

---

## 📄 License

Add the project's chosen license here before public distribution (for example, MIT). Until a license is added to the repository, all rights remain with the copyright holder.

---

<div align="center">

**ApiGuard** — Observe. Understand. Recover. 🛡️

<sub>Designed and documented by SYED MUNEEB (SMA STUDIO)</sub>

</div>
