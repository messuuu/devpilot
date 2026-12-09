# DevPilot

![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?logo=next.js&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-6DB33F?logo=springboot&logoColor=white)
![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white)

**Ask questions about a GitHub repository and get answers grounded in its code.** DevPilot indexes source files, retrieves relevant code with vector search, streams an answer, and attaches file citations so you can trace the response back to the repository.

## What it does

- Connects a user's GitHub account with OAuth and lists their repositories.
- Indexes eligible source files asynchronously and reports progress and failures.
- Skips generated, binary, oversized, and dependency-lock files during indexing.
- Chunks source with file and line metadata, creates Ollama embeddings, and stores them in PostgreSQL with pgvector.
- Retrieves repository-scoped code context for each question.
- Streams Groq-generated answers over Server-Sent Events (SSE), with citations and persistent chat sessions.
- Provides repository status, session history, and a responsive chat interface.

## System flows

### Repository indexing

```mermaid
flowchart TD
    A[User selects Index] --> B[POST /api/repos/{id}/index]
    B --> C[Authenticate user and verify repository ownership]
    C --> D[Remove old repository vectors]
    D --> E[Save INDEXING status and reset counters]
    E --> F[Queue asynchronous indexing job]
    F --> G[Decrypt GitHub OAuth token]
    G --> H[Fetch repository tree from GitHub]
    H --> I[Filter unsupported, generated, and oversized files]
    I --> J{More eligible files?}
    J -->|Yes| K[Fetch file contents]
    K --> L[Chunk code and attach path, line, and language metadata]
    L --> M[Generate embeddings with Ollama]
    M --> N[Write vector batches to PostgreSQL and pgvector]
    N --> O[Update processed-file and chunk counters]
    O --> J
    J -->|No| P[Save READY status and indexed timestamp]
    G -->|Unhandled error| R[Save FAILED status and error message]
    P --> S[Dashboard polls status and displays progress]
    R --> S
```

### Repository chat

```mermaid
flowchart TD
    A[User submits a question] --> B[POST /api/chat/sessions/{id}/messages]
    B --> C[Authenticate user and validate session ownership]
    C --> D{Repository status is READY?}
    D -->|No| E[Return an error]
    D -->|Yes| F[Save the user message]
    F --> G[Embed question and search pgvector]
    G --> H[Filter matches to the selected repository]
    H --> I[Build code context and citation metadata]
    I --> J[Build system and user prompts]
    J --> K[Generate response with Groq]
    K --> L[Stream tokens to the browser over SSE]
    L --> M[Persist assistant response and citations]
    M --> N[Send completed message event]
    N --> O[Render answer and source citations]
```

## Architecture

| Layer | Technologies | Responsibility |
| --- | --- | --- |
| Web client | Next.js, React, TypeScript, Tailwind CSS | OAuth-aware dashboard, repository indexing controls, chat sessions, SSE rendering |
| API | Java 21, Spring Boot, Spring Security, Spring AI | GitHub OAuth, repository indexing, retrieval, chat streaming, session APIs |
| Persistence | PostgreSQL, pgvector, Spring Data JPA | Users, repositories, indexing state, chat history, and code embeddings |
| Model services | Groq and Ollama | Groq generates chat responses; Ollama creates text embeddings |
| Source integration | GitHub REST API | Repository trees, file contents, and OAuth identity |

## Repository layout

```text
devpilot/
├── backend/backend/       # Spring Boot API and Dockerfile
├── client/                # Next.js application
├── postgres/              # Local database initialization scripts
├── docker-compose.yml     # Local pgvector/PostgreSQL service
└── README.md
```

## Run locally

### Prerequisites

- Java 21
- Node.js 20.9 or later and npm
- Docker Desktop
- Ollama with the `nomic-embed-text` model
- A GitHub OAuth App
- A Groq API key

### 1. Start PostgreSQL with pgvector

From the repository root:

```powershell
docker compose up -d postgres
```

The local database listens on `localhost:5433`. The compose file uses `devpilot` / `postgres` development credentials; do not reuse those credentials in a hosted environment.

### 2. Start Ollama

Make sure the Ollama service is running, then download the configured embedding model:

```powershell
ollama pull nomic-embed-text
```

The backend expects Ollama at `http://localhost:11434` by default. Groq handles chat generation; it does not replace the Ollama embedding service in this configuration.

### 3. Configure GitHub OAuth and backend environment

Set the backend environment variables in your terminal or IDE run configuration. Keep real values out of source files and Git.

| Variable | Purpose | Local value or default |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | GitHub OAuth App client ID | From your OAuth App |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth App secret | From your OAuth App |
| `GROQ_API_KEY` | Groq chat API credential | From Groq |
| `TOKEN_ENCRYPTOR_PASSWORD` | Encrypts stored GitHub access tokens | Generate and keep private |
| `TOKEN_ENCRYPTOR_SALT` | Salt for token encryption; use 16 hexadecimal characters | Generate and keep private |
| `DB_URL` | JDBC URL | `jdbc:postgresql://localhost:5433/devpilot` |
| `DB_USERNAME` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | `postgres` (local compose only) |
| `FRONTEND_URL` | Client origin | `http://localhost:3000` |
| `CORS_ALLOWED_ORIGINS` | Allowed client origin(s) | `http://localhost:3000` |
| `BACKEND_URL` | Public base URL used in OAuth callback | `http://localhost:8080` |
| `OLLAMA_BASE_URL` | Ollama server URL | `http://localhost:11434` |

For local GitHub OAuth, set the OAuth App callback URL to:

```text
http://localhost:8080/login/oauth2/code/github
```

Start the API from `backend/backend`:

```powershell
.\mvnw.cmd spring-boot:run
```

The API listens on `http://localhost:8080` by default.

### 4. Configure and start the web client

Create `client/.env.local` with:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

Then run:

```powershell
cd client
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration notes

- `application.properties` reads credentials from environment variables; it does not contain API keys.
- Changing the embedding model or its vector dimensions requires re-indexing repositories. The current pgvector configuration uses a dedicated 768-dimensional table named `vector_store_ollama`.
- The current JPA setting uses `ddl-auto=update` for schema creation during development. Use managed schema migrations before a production release.
- For hosted deployments, update GitHub's OAuth callback to the deployed backend URL and set `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `BACKEND_URL`, database credentials, and model credentials in the hosting provider's secret/environment settings.
- The hosted backend must be able to reach Ollama. `localhost` in a cloud container refers to that container, not your development computer.

## Security

- Never commit `.env` files, OAuth secrets, API keys, database passwords, or token-encryption values.
- Rotate any credential that has been pasted into a public issue, terminal recording, screenshot, or source repository.
- Keep `TOKEN_ENCRYPTOR_PASSWORD` and `TOKEN_ENCRYPTOR_SALT` stable and backed up securely. Changing or losing them can make previously stored GitHub tokens unreadable.
- Keep the database private and allow inbound PostgreSQL traffic only from the backend service.

## License

No license has been added yet. All rights are reserved unless a license is added to this repository.
