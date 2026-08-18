# Sales Intelligence Pipeline Automation Engine

A high-performance MERN stack automation pipeline designed for B2B sales development. Given a company URL, it runs a 4-step cascading LLM pipeline to research the company, identify exactly 3 key products, formulate exactly 3 Ideal Customer Profiles (ICPs) per product (9 total), and profile exactly 3 buying Personas per ICP (27 total).

All data elements are persisted in MongoDB with explicit relational referencing and a structured **Provenance Envelope** (audit trail + confidence metrics).

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (running locally on `mongodb://127.0.0.1:27017` or configured via `.env`)

### 2. Environment Setup

Create/Edit the backend configuration file in [`backend/.env`](file:///d:/MERN_Automation/backend/.env):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/sales_intelligence
MOCK_LLM=true # Set to false to use the live Groq API
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.3-70b-specdec
```

Create/Edit the frontend configuration file in [`frontend/.env`](file:///d:/MERN_Automation/frontend/.env):
```env
VITE_API_BASE=http://localhost:5000/api/pipeline
```

### 3. Starting the Services

#### Start Backend:
```bash
cd backend
npm install
npm run dev
```

#### Start Frontend:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🧪 Isolated Pipeline Testing
To run a standalone backend validation test that sweeps through all steps in isolation, clears collections, executes the orchestrator, and validates relational schema outputs:
```bash
cd backend
node test.js
```

---

## 🛠️ Architecture & Design Choices (Interview Write-Up)

### 1. Response Schema & Provenance Envelope Design
The brief requires wrapping every AI-generated/extracted field in a metadata envelope:
```typescript
interface ProvenanceEnvelope<T> {
  value: T;
  source: 'extractive' | 'generated';
  evidence: string; // Quote/URL from the site, or 'generated' if inferred
  confidence: number; // Scale 0-100
}
```

#### Engineering Decisions:
* **Why this design?** B2B sales development representatives (SDRs) are highly skeptical of AI hallucinations. If the pipeline states a buyer persona's main pain point is "legacy database bottlenecks," having the exact `evidence` quote from the company's engineering blog builds immediate trust.
* **Granularity vs. Cleanliness**: For arrays like `keyFeatures` or nested structures like `preferredChannel` (channel + reason), we wrap the **entire field** rather than wrapping individual bullet points. This prevents redundant metadata replication (e.g., writing the same evidence string 5 times for 5 features) while ensuring that the structured block is validated as a single cohesive unit.
* **Zod Coercion & JSON Mode**: We leverage Groq's JSON mode (`response_format: { type: "json_object" }`) coupled with Zod validation. The system prompt details the required JSON schema, and Zod enforces strict types.

---

### 2. Scaling to 100+ Companies Queued Simultaneously

In a production environment, running this pipeline synchronously or via simple async memory loops will cause memory bottlenecks, rate limits, and lost job states on server crashes. Here is how we would scale the backend to support massive concurrent queues:

```
[User API Request]
       │
       ▼
 [Express App] ──► [BullMQ Producer]
                         │
                         ▼
                  [Redis Queue]
                         │
       ┌─────────────────┴─────────────────┐
       ▼                                   ▼
[Worker 1 (Scraping)]               [Worker 2 (LLM Pipeline)]
       │                                   │
       ▼                                   ▼
 [Fetch / Headless]                 [Groq API Client]
       │                                   │ (Exponential Backoff
       │                                   │  on 429 Rate Limits)
       └─────────────────┬─────────────────┘
                         ▼
                  [MongoDB Cluster]
```

#### A. Distributed Job Queue (BullMQ + Redis)
Instead of executing sequential awaits directly in the HTTP request/response thread, we push incoming requests into a **Redis-backed BullMQ queue**:
* **Persistence**: If a backend server crashes mid-run, Redis keeps the job state. Once the worker restarts, it resumes from the last incomplete step.
* **Separation of Concerns**: Scraping and LLM generation tasks run inside isolated worker threads, preventing CPU starvation in our core Express app.

#### B. Throttling & Rate-Limiting per LLM Provider
Groq and OpenAI enforce strict Request-Per-Minute (RPM) and Tokens-Per-Minute (TPM) limits.
* **Queue Rate Limiting**: BullMQ can be configured to throttle jobs (e.g., max 20 active LLM jobs per minute).
* **Exponential Backoff with Jitter**: If we hit an LLM `429 Too Many Requests` code, our service captures the error and retries the API call using a backoff multiplier (e.g., retry in 2s, 4s, 8s, 16s + a random offset) to prevent "thundering herd" issues.

#### C. Scraping Isolation & Concurrency
* Web scraping is slow and network-heavy. We limit worker concurrency for scraping tasks to prevent target servers from blocking our IPs.
* **Proxies**: Rotate scrapers across a proxy pool (e.g., BrightData or ScrapeOps) to bypass Cloudflare protection.

#### D. Idempotency & Caching
* Before beginning a run, we check MongoDB for an existing `Company` matching the domain.
* If a company was analyzed within the last 7 days, we hit the **database cache** instead of hitting the scraping and LLM API layers, saving API tokens and compute power.

---

### 3. What We Would Do Differently With More Time

1. **Playwright/Puppeteer Scraper Services**: Standard HTTP `fetch` fails on Javascript-rendered Single Page Applications (SPAs) like React or Next.js sites. We would build a headless browser scraper to extract dynamic text.
2. **Interactive SDR Revision UI**: Let SDRs view the researched Company and edit/confirm details *before* generating downstream products and ICPs. Providing a "human-in-the-loop" approval step dramatically increases the quality of downstream Personas.
3. **Graph DB/Vector Store Integration**: Store products, ICPs, and Personas in a Graph Database (like Neo4j) or Vector Store. This would let sales reps search across personas semantically (e.g. "Find all personas in healthcare who object to integration costs").
4. **Mongoose Aggregations for Trees**: Replace the nested query loops in `GET /run/:id/tree` with a single Mongoose database aggregation using `$lookup` and `$graphLookup` for maximum speed and sub-millisecond retrieval.
