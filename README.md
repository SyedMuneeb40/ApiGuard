<div align="center">

# 🛡️ ApiGuard

### Intelligent API Monitoring · AI-Powered Incident Insights · Automated Recovery Alerts

<p>
  <img src="https://img.shields.io/badge/Status-Project%20Documentation-6C5CE7?style=for-the-badge" alt="Project documentation">
  <img src="https://img.shields.io/badge/Architecture-Event--Driven-0984E3?style=for-the-badge" alt="Event driven architecture">
  <img src="https://img.shields.io/badge/AI-RAG%20%2B%20OpenAI-00B894?style=for-the-badge" alt="RAG and OpenAI">
</p>

<p>
  <strong>Monitor your APIs. Understand incidents. Recover with confidence.</strong>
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
| **API Base Path**    | `/api/v1`               |

> Replace the placeholders above when the application is deployed.

---

## 📌 Overview

**ApiGuard** is an API monitoring and incident intelligence platform designed to help developers keep track of their external and internal API services.

Users can organize endpoints into projects, configure authentication, define expected response structures, and schedule automated health checks. When an API starts failing, ApiGuard records the failure, creates an incident, uses AI with relevant knowledge-base context to explain the problem, and sends an alert email with suggested troubleshooting steps. When the API recovers, a recovery notification is sent.

The platform combines a MERN-based application with background processing, RabbitMQ, Retrieval-Augmented Generation (RAG), and OpenAI-powered analysis.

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
4. Compare actual responses against the expected status and response structure.
5. Track consecutive failures and recovery states.
6. Generate AI-assisted incident explanations using relevant knowledge sources.
7. Notify users when an incident opens and when service recovers.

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
      <h3>🤖 AI Incident Intelligence</h3>
      Generate incident explanations and suggested fixes with relevant knowledge-base context.
    </td>
    <td>
      <h3>📚 RAG Knowledge Base</h3>
      Upload PDF, TXT, and Markdown documents for parsing, chunking, and retrieval.
    </td>
  </tr>
  <tr>
    <td>
      <h3>📨 Alert & Recovery Emails</h3>
      Send an incident alert when an API goes down and a recovery email when it becomes healthy.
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
| Frontend              | React.js                             |
| Backend               | Node.js, Express.js                  |
| Database              | MongoDB                              |
| Background processing | Background jobs / worker             |
| Messaging             | RabbitMQ                             |
| AI integration        | OpenAI                               |
| Knowledge retrieval   | Retrieval-Augmented Generation (RAG) |
| Vector representation | 768-dimensional embeddings           |
| API format            | REST, JSON                           |
| File ingestion        | PDF, TXT, Markdown                   |

### Stack at a Glance

<p>
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?style=flat-square&logo=react&logoColor=20232A" alt="React">
  <img src="https://img.shields.io/badge/Node.js-Runtime-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-Backend-000000?style=flat-square&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/RabbitMQ-Messaging-FF6600?style=flat-square&logo=rabbitmq&logoColor=white" alt="RabbitMQ">
  <img src="https://img.shields.io/badge/OpenAI-AI%20Integration-412991?style=flat-square&logo=openai&logoColor=white" alt="OpenAI">
</p>

---

## 🏗️ System Architecture

ApiGuard separates user-facing API operations from scheduled monitoring and document-processing workloads. The application API handles authentication and user requests, while background workers perform recurring checks and asynchronous processing.

### High-Level Architecture

```mermaid
flowchart TB
    U["👤 User"] --> FE["React Frontend"]
    FE <-->|"HTTPS / JSON"| API["Express REST API<br/>/api/v1"]

    API --> AUTH["Authentication &<br/>Session / Cookie"]
    API --> DB[("MongoDB")]
    API --> DOC["Document Upload<br/>& Processing Request"]

    DOC --> MQ["RabbitMQ"]
    MQ --> DW["Document Processing Worker"]
    DW --> PARSE["Parse · Chunk · Embed"]
    PARSE --> KB[("Knowledge Chunks<br/>768-D Embeddings")]

    SCHED["Scheduled Monitoring<br/>Every 5 Minutes"] --> MW["Monitoring Worker"]
    MW --> DB
    MW --> TARGET["Configured Target APIs"]
    TARGET --> MW
    MW --> VALIDATE["Status & Response<br/>Validation"]
    VALIDATE --> DB

    MW --> INCIDENT["Incident Lifecycle"]
    INCIDENT --> RAG["RAG Retrieval"]
    KB --> RAG
    RAG --> AI["OpenAI Analysis"]
    AI --> INCIDENT
    INCIDENT --> EMAIL["Email Notifications<br/>Alert / Recovery"]
```

### Main Components

| Component          | Responsibility                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| React frontend     | Provides the user interface for projects, monitors, incidents, documents, and dashboard data.                |
| Express API        | Exposes REST endpoints, validates requests, enforces authentication, and applies ownership checks.           |
| MongoDB            | Stores users, projects, monitors, checks, incidents, documents, and knowledge chunks.                        |
| Monitoring worker  | Executes scheduled API checks, validates responses, updates monitor state, and manages incident transitions. |
| RabbitMQ           | Provides messaging infrastructure for asynchronous/background workflows.                                     |
| Document worker    | Processes uploaded knowledge files and prepares searchable chunks and embeddings.                            |
| RAG layer          | Retrieves relevant knowledge chunks for incident analysis.                                                   |
| OpenAI integration | Produces AI-assisted incident explanations and suggested solutions.                                          |
| Email service      | Delivers incident and recovery notifications.                                                                |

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
    G --> I{"2 consecutive passes?"}
    H --> J{"2 consecutive failures?"}
    I -->|Yes| K["Set monitor to healthy"]
    I -->|No| L["Keep current state"]
    J -->|Yes| M["Set monitor to down"]
    J -->|No| L
    M --> N["Create / update incident"]
    N --> O["Retrieve relevant RAG context"]
    O --> P["Generate AI explanation & solution"]
    P --> Q["Send incident alert email"]
    K --> R["Resolve open incident"]
    R --> S["Send recovery email"]
```

### 📚 Knowledge Ingestion & RAG Flow

```mermaid
flowchart TD
    A["User uploads PDF / TXT / MD"] --> B["Validate file type & size"]
    B --> C["Create document record"]
    C --> D["Queue background processing"]
    D --> E["Extract text"]
    E --> F["Split text into chunks"]
    F --> G["Generate 768-dimensional embeddings"]
    G --> H[("Store KnowledgeChunk records")]
    I["New API incident"] --> J["Build retrieval context"]
    H --> J
    J --> K["Send relevant context to AI"]
    K --> L["Incident explanation & suggested fixes"]
```

---

## 🧠 Core Domain Model

ApiGuard's data model is organized around ownership, projects, API monitors, monitoring history, incident lifecycle, and knowledge documents.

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
        number maxResponseMs
        string state
    }
    CHECK {
        ObjectId _id
        ObjectId monitorId
        boolean passed
        number httpStatus
        number responseMs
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
        array embedding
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
| Two consecutive failed checks     | `down`                              |
| Two consecutive successful checks | `healthy`                           |
| Monitor manually paused           | `isPaused = true`                   |
| Manual check succeeds             | Monitor becomes healthy immediately |

**Check history retention:** Check records use a `createdAt` TTL index so that records expire after 30 days.

---

## 🔐 Authentication & Security

Security is applied at the API boundary and throughout data access.

- **Session-based authentication:** Login establishes a cookie-based authenticated session.
- **Password protection:** Passwords are stored as hashes, never as plain text.
- **Ownership enforcement:** The authenticated user's identity is taken from the session, never trusted from frontend-supplied `userId` values.
- **Resource isolation:** Requests for another user's records return `404`.
- **Sensitive-data protection:** Passwords, tokens, API keys, and stored credentials are never returned in API responses.
- **Credential encryption:** Project authentication secrets are encrypted before being stored.
- **Input validation:** Backend validation is required for incoming data.
- **CSRF / origin protection:** Mutating requests use `X-Requested-With: APIGuard` and backend Origin checks.
- **SSRF protection:** User-configured target URLs must block localhost and internal IP ranges; redirects must also be checked.
- **Login throttling:** Five login attempts are allowed per 15-minute window.
- **Manual-check throttling:** A monitor's manual check endpoint is limited to once per minute.

> Production deployments should also use HTTPS, secure cookie settings, protected environment secrets, and appropriately restricted infrastructure access.

---

## 🔑 Project Authentication Modes

Authentication can be configured at the project level and reused by its monitors.

| Mode           | Configuration                                                  |
| -------------- | -------------------------------------------------------------- |
| `none`         | No project-level authentication.                               |
| `apiKey`       | Uses a configured header name and API key secret.              |
| `bearerLogin`  | Calls a login endpoint and extracts a token using `tokenPath`. |
| `sessionLogin` | Uses a login endpoint and session/cookie-based authentication. |

Credentials are stored in encrypted form. The configured header name supports dynamic header keys, including names such as `x-api-key`.

---

## 📡 API Reference

**Base path:** `/api/v1`

All endpoints require authentication except registration and login. JSON is used for request and response bodies, except file uploads, which use `multipart/form-data`.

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
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Name is required"
  }
}
```

### Authentication

| Method | Endpoint         | Description                                  |
| ------ | ---------------- | -------------------------------------------- |
| `POST` | `/auth/register` | Create an account.                           |
| `POST` | `/auth/login`    | Authenticate and establish a session cookie. |
| `POST` | `/auth/logout`   | End the current session.                     |
| `GET`  | `/auth/me`       | Return the authenticated user or `401`.      |

### Projects

| Method   | Endpoint                  | Description                               |
| -------- | ------------------------- | ----------------------------------------- |
| `GET`    | `/projects`               | List the user's projects.                 |
| `POST`   | `/projects`               | Create a project.                         |
| `GET`    | `/projects/:id`           | Get project details.                      |
| `PATCH`  | `/projects/:id`           | Update changed project fields.            |
| `PATCH`  | `/projects/:id/pause`     | Pause or resume a project.                |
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
| `GET`  | `/incidents/:id`                    | Get incident details, failures, AI explanation, solutions, and sources. |
| `GET`  | `/dashboard/summary`                | Get total, healthy, down, paused, and open-incident counts.             |

> Incidents are created and resolved by the background worker, not directly by frontend requests.

### Documents

| Method   | Endpoint                         | Description                                   |
| -------- | -------------------------------- | --------------------------------------------- |
| `POST`   | `/documents`                     | Upload knowledge documents.                   |
| `GET`    | `/projects/:projectId/documents` | List project documents and processing status. |
| `DELETE` | `/documents/:id`                 | Delete a document and its associated chunks.  |

### Request Headers

| Header                           | Usage                                                       |
| -------------------------------- | ----------------------------------------------------------- |
| `Content-Type: application/json` | JSON request bodies.                                        |
| `Cookie`                         | Browser-managed authenticated session cookie.               |
| `X-Requested-With: APIGuard`     | Required for mutating requests (`POST`, `PATCH`, `DELETE`). |
| `Origin`                         | Checked by the backend for origin / CSRF protection.        |

### HTTP Status Codes

| Status | Meaning                                             |
| ------ | --------------------------------------------------- |
| `200`  | Successful request.                                 |
| `201`  | Resource created.                                   |
| `202`  | File accepted; processing continues asynchronously. |
| `400`  | Invalid input.                                      |
| `401`  | Authentication required or invalid.                 |
| `403`  | CSRF or origin validation failed.                   |
| `404`  | Resource not found or not owned by the user.        |
| `409`  | Conflict, such as an already registered email.      |
| `413`  | File too large.                                     |
| `429`  | Rate limit exceeded.                                |
| `500`  | Internal server error.                              |

---

## 📂 Document Processing Limits

| Rule                        | Limit                           |
| --------------------------- | ------------------------------- |
| Supported formats           | PDF, TXT, MD                    |
| Files per upload request    | Up to 5                         |
| Maximum file size           | 10 MB per file                  |
| Maximum chunks per document | 1,000                           |
| Initial response            | `202 Accepted`                  |
| Processing states           | `processing`, `ready`, `failed` |

---

## ⚙️ Monitoring Behaviour

- Default scheduled interval: **5 minutes**.
- Version 1 monitors **GET endpoints only**. Authentication login calls are separate.
- A check evaluates the expected HTTP status and configured response structure.
- The actual response is compared with the saved response schema; the saved schema is not silently expanded from a new response.
- Two consecutive failures move a monitor to `down`.
- Two consecutive passes move a monitor to `healthy`.
- A successful manual check can immediately mark the monitor healthy.
- Manual checks are rate-limited to one request per monitor per minute.
- A failing monitor can create an incident and trigger AI-assisted analysis and an alert email.
- Recovery resolves the open incident and triggers a recovery email.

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

The project specification defines the product architecture and API contract, but does not provide the final repository structure, exact package scripts, environment-variable names, or deployment configuration. Add the verified setup instructions here once those implementation details are finalized.

### Prerequisites

- Node.js (use the version selected by the project)
- npm, pnpm, or yarn (depending on the repository configuration)
- MongoDB
- RabbitMQ
- OpenAI API credentials for AI-powered analysis

### Installation

```bash
# Clone the repository
git clone YOUR_REPOSITORY_URL

# Move into the project directory
cd ApiGuard

# Install dependencies using the package manager configured in the repository
npm install
```

### Environment Variables

Create the required environment file(s) based on the actual backend and frontend configuration.

```env
# Add the verified variables used by your implementation.
# Never commit real credentials or production secrets.
```

### Run Locally

Add the exact development commands from the repository's `package.json` files:

```bash
# Add verified frontend command
# Add verified backend command
# Add verified worker command
```

---

## 🗺️ Roadmap

The following items are potential areas for future development, not claims about currently implemented functionality.

- [ ] Finalize production deployment and public demo.
- [ ] Add verified setup and environment documentation.
- [ ] Add automated test coverage for API, worker, and incident workflows.
- [ ] Add operational metrics and worker observability.
- [ ] Expand monitoring methods beyond the Version 1 GET-only scope.
- [ ] Add team collaboration and role-based access if required.

---

## 🧪 Quality & Engineering Principles

- Validate all incoming data on the backend.
- Keep user ownership checks server-side.
- Keep credentials encrypted and out of API responses.
- Separate request/response handling from background processing.
- Keep monitoring history bounded through TTL retention.
- Make incident transitions deterministic and traceable.
- Keep AI output grounded in retrieved knowledge and recorded failure details.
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
