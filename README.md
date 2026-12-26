# 🏛️ CivicLens-AI
### Agentic-Style Legislative Intelligence • Congressional Research • AI-Powered Policy Analysis

<p align="center">
  <a href="https://civiclens-liart.vercel.app/">
    <img src="https://img.shields.io/badge/🌐_LIVE_DEMO-Visit_CivicLens-2563EB?style=for-the-badge" alt="Live Demo"/>
  </a>
  <a href="https://civiclens-api-03fw.onrender.com/docs">
    <img src="https://img.shields.io/badge/⚡_API-Explore_Documentation-16A34A?style=for-the-badge" alt="API Documentation"/>
  </a>
  <a href="https://github.com/Ayushcodes-hub/CivicLens-AI">
    <img src="https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github" alt="GitHub"/>
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black"/>
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square&logo=fastapi&logoColor=white"/>
  <img src="https://img.shields.io/badge/Groq-AI_Inference-F55036?style=flat-square"/>
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=flat-square&logo=supabase&logoColor=white"/>
  <img src="https://img.shields.io/badge/Vercel-Deployed-000000?style=flat-square&logo=vercel"/>
  <img src="https://img.shields.io/badge/Render-Deployed-46E3B7?style=flat-square&logo=render&logoColor=black"/>
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square"/>
</p>

<p align="center">
  <b>Making American legislation understandable, searchable, traceable and accessible through AI and official government data.</b>
</p>

---

## 🌐 Experience CivicLens AI

| Resource | Link |
|---|---|
| 🚀 Live Application | [civiclens-liart.vercel.app](https://civiclens-liart.vercel.app/) |
| ⚙️ Backend API | [civiclens-api-03fw.onrender.com](https://civiclens-api-03fw.onrender.com) |
| 📖 Interactive API Documentation | [Swagger UI](https://civiclens-api-03fw.onrender.com/docs) |
| ❤️ Backend Health | [Health Check](https://civiclens-api-03fw.onrender.com/api/health) |
| 💻 Source Code | [GitHub Repository](https://github.com/Ayushcodes-hub/CivicLens-AI) |

---

## 📌 Table of Contents

- [1. Introduction](#-1-introduction)
- [2. The Problem](#-2-the-problem)
- [3. Our Solution](#-3-our-solution)
- [4. Features](#-4-platform-features)
- [5. AI Research Engine](#-5-ai-research-engine)
- [6. Legislative Intelligence](#-6-legislative-intelligence)
- [7. Technology Stack](#-7-technology-stack)
- [8. System Architecture](#-8-system-architecture)
- [9. Data Sources](#-9-data-sources)
- [10. Database Architecture](#-10-database-architecture)
- [11. API Reference](#-11-api-reference)
- [12. Installation and Local Development](#-12-installation-and-local-development)
- [13. Environment Configuration](#-13-environment-configuration)
- [14. Deployment](#-14-deployment)
- [15. Security and Responsible AI](#-15-security-and-responsible-ai)
- [16. Project Structure](#-16-project-structure)
- [17. Future Roadmap](#-17-future-roadmap)
- [18. Contributing](#-18-contributing)
- [19. License](#-19-license)

---

# 🏛️ 1. Introduction

**CivicLens AI** is an AI-powered legislative intelligence and congressional research platform designed to make the United States legislative process easier to understand.

It combines official government legislative records, real-time data retrieval, structured databases, AI-assisted analysis and interactive visualizations into one unified research experience.

Instead of navigating multiple government websites, searching through lengthy legislative documents and interpreting complicated procedural terminology, users can explore congressional activity through an intuitive interface.

CivicLens brings together:

- Congressional legislation and bill tracking.
- Legislative progress and historical records.
- House and Senate information.
- Congressional member profiles.
- Legislative voting and sponsorship analysis.
- AI-powered bill explanations.
- Policy research and historical context.
- Official government document discovery.
- Constituent communication assistance.

### 🎯 Mission

To make legislative information more accessible, transparent and understandable through technology.

### 💡 Vision

A future where citizens, students, journalists, researchers and policymakers can understand what their government is doing without needing specialized legal or political expertise.

---

# 🔍 2. The Problem

Legislative information is publicly available, but accessibility and usability remain significant challenges.

### Fragmented information

Legislative information is distributed across government portals, bill records, committee documents, voting records and historical archives.

### Complex legislative language

Bills often contain lengthy legal provisions, procedural terminology and technical language that can be difficult for ordinary citizens to understand.

### Limited legislative context

Knowing that a bill was introduced or passed does not necessarily explain:

- What the legislation actually does.
- Who is affected.
- What legislative steps have occurred.
- Whether it became law.
- What its potential economic or fiscal implications are.

### Difficulty comparing representatives

Understanding a legislator's sponsorship activity, voting history and legislative record requires examining multiple datasets.

### The CivicLens approach

CivicLens combines these information sources and provides an accessible research interface with AI-assisted explanations while preserving links to official records.

---

# 🚀 3. Our Solution

CivicLens follows a data-first architecture.

Official government data is retrieved and processed by the backend. Relevant legislative information is stored in PostgreSQL, queried through FastAPI and presented through a modern React interface.

AI capabilities operate on retrieved legislative context rather than relying solely on general model knowledge.

The platform is designed around four principles:

| Principle | Implementation |
|---|---|
| Transparency | Official government records and source links |
| Accessibility | Clear explanations of complex legislation |
| Evidence | Context-grounded AI research |
| Intelligence | Structured analysis and legislative insights |

---

# ✨ 4. Platform Features

## 📰 A. Congressional Today

A centralized view of congressional activity.

Users can explore recent legislative developments and access relevant legislative records.

## ⚡ B. Live Legislative Tracker

Follow bills as they move through the legislative process.

The tracker identifies legislative stages including:

- Introduced.
- In committee.
- Passed House.
- Passed Senate.
- Passed both chambers.
- Sent to the President.
- Enacted into law.
- Vetoed.
- In progress.

Features include:

- Latest legislative movement.
- Bill identification and titles.
- Action dates and available action times.
- Search within the legislative feed.
- Stage-based filtering.
- Legislative progression indicators.
- Links to official congressional information.

## 📜 C. Congressional Bill Explorer

Search and investigate legislation across Congresses.

Supported filters include:

- Congress number.
- Bill status.
- Bill type.
- Originating chamber.
- Sponsor.
- Political party.
- State.
- Bill title.

Bill records include structured legislative information, sponsor details, official URLs and latest actions.

## ⚖️ D. Laws and Enacted Legislation

Explore legislation recorded as enacted.

The platform distinguishes enacted laws from bills that remain in other stages of the legislative process.

Users can investigate the legislative history and access official records.

## 👥 E. Congressional Member Directory

Explore congressional representatives and senators.

Available information includes:

- Member name.
- Political party.
- State.
- Chamber.
- Official biographical information.
- Member photograph when available.

## 📊 F. Congressional Performance Scorecards

Examine legislative activity associated with individual members.

Available indicators include:

- Sponsored legislation.
- Bills that reached later legislative stages.
- Enacted legislation.
- Sponsorship-to-enactment rate.
- Career cosponsorship count.
- Available voting activity.
- Recent sponsored legislation.

The platform also retrieves ideology-related information from Voteview where available.

These indicators describe recorded legislative activity; they should not be interpreted as a complete measure of an elected official's performance.

## 🗳️ G. Voting Records and Political Analysis

CivicLens integrates congressional information with historical voting datasets.

The platform includes capabilities for:

- Member voting records.
- Roll-call information.
- Party voting comparisons.
- Presidential voting comparisons where applicable.
- Recent voting history.
- Voteview-based ideological positioning.

## 🤖 H. AI Legislative Research

Ask questions about congressional legislation using natural language.

Examples:

- What does this bill actually do?
- What are its major provisions?
- What happened to this bill in Congress?
- What is the difference between this bill and another?
- What is its current legislative status?
- What are the possible economic implications?
- What does the legislative record say about its progress?

The AI research system uses retrieved congressional context and relevant stored records to generate explanations.

## 📑 I. Detailed Bill Analysis

CivicLens generates structured AI-assisted bill analysis.

The analysis covers:

| Analysis Area | Description |
|---|---|
| Executive Summary | Concise overview |
| Key Provisions | Main legislative provisions |
| What It Does | Explanation of the legislation |
| People Affected | Groups potentially affected |
| Economic Impact | Potential economic implications |
| Fiscal Impact | Potential government spending and revenue implications |
| Government Impact | Institutional and administrative implications |
| Historical Context | Relevant legislative background |
| Presidential Context | President serving on the relevant action date |
| Legislative Status | Recorded legislative progress |
| Advantages | Potential benefits |
| Disadvantages | Potential drawbacks |
| Uncertainties | Missing information and limitations |
| Overall Assessment | Structured concluding analysis |

Analysis results are stored in the database and can be reused when the corresponding legislative record has not changed.

## 💬 J. AI Bill Assistant

Ask questions about a specific bill.

The assistant retrieves the bill's information, actions, summaries and relevant legislative context before generating an answer.

## 📝 K. Constituent Letter Assistant

Generate a short, polite constituent communication draft using the information provided by the user.

The assistant preserves placeholders for personal information rather than inventing an address or identity.

## 📚 L. Legislative Procedure and Government Research

The AI research system can retrieve relevant government documents from GovInfo for certain procedural and legislative questions.

This supports research involving topics such as:

- Congressional committees.
- Legislative procedure.
- Filibusters.
- Cloture.
- Vetoes.
- House and Senate processes.
- Historical congressional documents.

---

# 🧠 5. AI Research Engine

CivicLens integrates large language model inference with official legislative data.

### AI architecture

1. The user submits a natural-language question.
2. The backend identifies the relevant Congress, bill or member context.
3. Relevant legislative records are retrieved from Supabase and official government APIs.
4. Historical and current legislative context is assembled.
5. Relevant government document search results may be retrieved.
6. The AI model generates an explanation.
7. The response is returned to the frontend alongside available source information.

### AI technologies

- Groq API for model inference.
- Configurable model selection through environment variables.
- Structured JSON output for bill analysis.
- Context compression and bounded input size.
- Conversation history support.
- Cached legislative analysis.
- Evidence-oriented prompting.

### Evidence-first AI

CivicLens is designed to distinguish recorded facts from analysis.

Its AI instructions emphasize:

- Do not invent bill provisions.
- Do not fabricate dates or voting figures.
- Do not assume that cosponsorship represents a vote.
- Do not infer presidential approval merely from the President serving at a particular time.
- Identify missing official summaries.
- Acknowledge incomplete records.
- Explain when a conclusion is an estimate or judgment.

**Important:** AI-generated analysis is informational and should be checked against the linked official legislative record. It is not a substitute for legal, financial or policy expertise.

---

# 🛠️ 6. Technology Stack

CivicLens uses a modern full-stack architecture built around React, TypeScript, Python, FastAPI, PostgreSQL and AI inference.

## Frontend

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| TypeScript 5.7 | Static typing and maintainability |
| Vite 6 | Development server and production build |
| Recharts 2 | Data visualization |
| Lucide React | Interface icons |
| Tailwind CSS 3 | Styling utilities |
| PostCSS | CSS processing |

## Backend

| Technology | Purpose |
|---|---|
| Python | Backend development |
| FastAPI | Asynchronous API framework |
| Pydantic 2 | Request and data validation |
| Uvicorn | ASGI application server |
| HTTPX | Asynchronous HTTP requests |
| APScheduler 3 | Scheduled synchronization |
| python-dotenv | Environment configuration |

## Artificial Intelligence

| Technology | Purpose |
|---|---|
| Groq | AI inference infrastructure |
| Groq SDK | Model integration |
| Configurable LLM | Legislative explanations and analysis |
| Structured JSON output | Consistent analytical responses |
| Context retrieval | Evidence-grounded research |

## Database and Infrastructure

| Technology | Purpose |
|---|---|
| Supabase | Managed backend database platform |
| PostgreSQL | Relational data storage |
| JSONB | Flexible government record storage |
| Vercel | Frontend hosting |
| Render | Backend hosting |
| GitHub | Version control and source management |

---

# 🏗️ 7. System Architecture

```mermaid
flowchart TD
    U["Citizen / Researcher / Student"] --> F["React 19 + TypeScript Frontend"]
    F -->|"REST API Requests"| B["FastAPI Backend"]
    
    B --> C["Congress.gov API v3"]
    B --> G["GovInfo API"]
    B --> V["Voteview Dataset"]
    
    B --> D[("Supabase PostgreSQL")]
    B --> A["Groq AI Inference"]
    
    A --> B
    C --> B
    G --> B
    V --> B
    
    D --> B
    B -->|"JSON Responses"| F
    F --> U
    
    S["APScheduler"] -->|"Scheduled Sync"| B
```

### Architectural layers

**Presentation Layer**

React and TypeScript provide the interactive user interface.

**Application Layer**

FastAPI manages requests, validation, data retrieval, synchronization and AI orchestration.

**Data Integration Layer**

Government APIs and external research datasets provide legislative information.

**Persistence Layer**

Supabase PostgreSQL stores bills, legislative actions and AI analysis.

**Intelligence Layer**

Groq-powered AI processes retrieved context and generates explanations.

---

# 🏛️ 8. Data Sources

CivicLens prioritizes official and identifiable sources.

| Source | Purpose |
|---|---|
| [Congress.gov API](https://api.congress.gov/) | Bills, members, actions, summaries and House votes |
| [GovInfo](https://www.govinfo.gov/) | Official government publications and documents |
| [Voteview](https://voteview.com/) | Historical congressional voting and ideological datasets |
| [Congress.gov](https://www.congress.gov/) | Official legislative records and bill pages |

### Congress.gov API v3

Primary source for congressional information.

The backend retrieves:

- Congress information.
- Bills and resolutions.
- Bill actions.
- Bill summaries.
- Policy subjects.
- Sponsors and cosponsors.
- Congressional members.
- House roll-call information.

### GovInfo

Used for relevant government document discovery and procedural research.

### Voteview

Used for historical voting datasets and member ideology-related calculations.

**Data integrity:** External datasets may have different coverage periods, update schedules and definitions. CivicLens presents them as separate research inputs rather than treating every source as interchangeable.

---

# 🗄️ 9. Database Architecture

CivicLens uses Supabase PostgreSQL as its persistent data layer.

The database schema is defined in `database/schema.sql`.

### Core tables

| Table | Responsibility |
|---|---|
| `bills` | Congressional bill records |
| `bill_actions` | Legislative action history |
| `bill_analyses` | AI-generated bill analysis |
| `members` | Congressional member records |
| `congressional_votes` | Congressional voting information |
| `sync_logs` | Synchronization tracking structure |

### Database design

The `bills` table uses a UUID primary key and a unique constraint across:

`congress + bill_type + bill_number`

This prevents duplicate records for the same legislative item.

The `bill_actions` table associates actions with bill records.

The `bill_analyses` table stores structured AI output in JSONB format.

Additional indexes support common queries involving:

- Congress.
- Bill status.
- Latest action date.
- Bill titles.
- Sponsors.
- Bill-to-action relationships.
- Bill-to-analysis relationships.

Row Level Security is enabled for the main tables, with public read policies defined in the supplied schema.

### Initial database setup

1. Create a Supabase project.
2. Open the SQL Editor.
3. Copy the contents of `database/schema.sql`.
4. Execute the SQL.
5. Configure the backend credentials.

---

# 🔌 10. API Reference

The backend exposes a REST API through FastAPI.

Interactive documentation:

**[Open CivicLens Swagger API Documentation](https://civiclens-api-03fw.onrender.com/docs)**

### Health and general information

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/congress` | Retrieve Congress information |

### Legislative records

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/bills` | Search and filter bills |
| GET | `/api/bills/{congress}/{bill_type}/{number}` | Retrieve bill details |
| GET | `/api/laws/{congress}` | Retrieve enacted laws |
| GET | `/api/tracker/{congress}` | Legislative movement tracker |
| GET | `/api/statistics/{congress}` | Legislative statistics |

### Synchronization

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/sync/{congress}` | Synchronize a Congress |
| POST | `/api/sync-all` | Synchronize a Congress range |

Example:

```http
POST /api/sync/119?max_pages=5
```

### Congressional members

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/members/{congress}` | Retrieve member records |
| GET | `/api/members/detail/{bioguide_id}` | Retrieve member information |
| GET | `/api/roster/{congress}` | Retrieve a congressional roster |
| GET | `/api/member/{bioguide}` | Retrieve member details |
| GET | `/api/scorecard/{congress}/{bioguide}` | Retrieve member scorecard |

### AI and research

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/analysis/{congress}/{bill_type}/{number}` | Generate or retrieve bill analysis |
| POST | `/api/ai/ask` | General legislative AI assistant |
| POST | `/api/ai/bill/{c}/{t}/{n}` | Ask questions about a bill |
| POST | `/api/ai/member/{c}/{bioguide}` | Ask questions about a member |
| POST | `/api/ai/letter` | Generate constituent letter drafts |

### Voting and research

Additional routes include:

- `/api/house-votes/{congress}/{session}`
- `/api/house-votes/{congress}/{session}/{number}`
- `/api/record/{c}/{bioguide}`
- `/api/ideology/{c}/{bioguide}`

For the complete request and response schemas, see the interactive Swagger documentation.

---

# 💻 11. Installation and Local Development

Follow these instructions to run CivicLens locally.

## Prerequisites

- Python 3.11 or later, subject to dependency compatibility.
- Node.js and npm.
- Git.
- Supabase account.
- Congress.gov API key.
- Groq API key.
- Optional GovInfo API key.

## Step 1. Clone the repository

```bash
git clone https://github.com/Ayushcodes-hub/CivicLens-AI.git

cd CivicLens-AI
```

## Step 2. Configure the database

Create a Supabase project.

Execute:

```text
database/schema.sql
```

inside the Supabase SQL Editor.

## Step 3. Configure the backend

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Activate it on Linux or macOS:

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside `backend/`.

Add the environment variables described in the next section.

## Step 4. Start the backend

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

Health check:

```text
http://127.0.0.1:8000/api/health
```

## Step 5. Configure the frontend

Open a new terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create `frontend/.env.local`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

## Step 6. Start the frontend

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## Step 7. Build for production

```bash
npm run build
```

The production frontend build is generated in:

```text
frontend/dist/
```

---

# 🔐 12. Environment Configuration

CivicLens uses environment variables to separate credentials and deployment-specific settings from application code.

### Backend environment variables

Create `backend/.env`:

```env
CONGRESS_API_KEY=your_congress_api_key

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_supported_groq_model

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

DEFAULT_CONGRESS=119
SYNC_INTERVAL_MINUTES=5

CORS_ORIGINS=https://civiclens-liart.vercel.app
```

Optional:

```env
GOVINFO_API_KEY=your_govinfo_api_key
```

The backend can also use the Congress.gov key as a fallback for GovInfo requests.

### Frontend environment variables

Create `frontend/.env.local`:

```env
VITE_API_URL=https://civiclens-api-03fw.onrender.com
```

### Important security rules

- Never commit `.env` files.
- Never expose API keys in frontend code.
- Never expose the Supabase service-role key to browser clients.
- Keep production credentials in hosting-provider environment settings.
- Use restricted credentials wherever possible.
- Rotate credentials immediately if they are accidentally exposed.

---

# ☁️ 13. Deployment

CivicLens is deployed using separate frontend and backend hosting services.

### Frontend — Vercel

Production URL:

[https://civiclens-liart.vercel.app/](https://civiclens-liart.vercel.app/)

Configuration:

| Setting | Value |
|---|---|
| Framework | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variable | `VITE_API_URL` |

Set:

```env
VITE_API_URL=https://civiclens-api-03fw.onrender.com
```

### Backend — Render

Production URL:

[https://civiclens-api-03fw.onrender.com](https://civiclens-api-03fw.onrender.com)

Configuration:

| Setting | Value |
|---|---|
| Runtime | Python |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

Configure all backend environment variables in the Render dashboard.

### Production verification

Check the backend:

```text
https://civiclens-api-03fw.onrender.com/api/health
```

Open the API documentation:

```text
https://civiclens-api-03fw.onrender.com/docs
```

Open the frontend:

```text
https://civiclens-liart.vercel.app/
```

---

# 🛡️ 14. Security and Responsible AI

CivicLens is designed around public legislative information, transparent sourcing and responsible AI-assisted research.

### Data security

- Environment-based secrets management.
- Backend-only service-role credentials.
- Database Row Level Security.
- CORS configuration.
- Server-side API integrations.
- Parameter validation through Pydantic.

### AI responsibility

AI-generated explanations can contain errors or omissions.

CivicLens therefore emphasizes:

- Official source verification.
- Clear separation between facts and interpretations.
- Acknowledgment of missing information.
- No fabricated legislative actions.
- No unsupported assumptions about political motives.
- Verification against official government records.

### Data limitations

Government APIs and external datasets can be incomplete, delayed or unavailable.

A missing record does not necessarily mean an event never occurred.

Legislative stage classifications are derived from recorded action text and should be verified against the official bill history.

---

# 📁 15. Project Structure

```text
CivicLens-AI/
│
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── ai.py
│   │   ├── congress.py
│   │   ├── database.py
│   │   └── presidents.py
│   │
│   ├── requirements.txt
│   └── .env                  # Local only; never commit
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── style.css
│   │
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.ts
│   └── .env.local            # Local only; never commit
│
├── database/
│   └── schema.sql
│
├── references/
│   └── api.congress.gov/     # Official API reference submodule
│
├── .gitignore
└── README.md
```

---

# 🗺️ 16. Future Roadmap

CivicLens is an evolving legislative intelligence project.

Potential future improvements include:

- [ ] Advanced semantic search across legislative documents.
- [ ] Retrieval-Augmented Generation (RAG) over full bill text and government publications.
- [ ] Cross-Congress legislative comparison.
- [ ] Advanced bill similarity detection.
- [ ] Committee-level analytics.
- [ ] More comprehensive Senate roll-call coverage.
- [ ] Legislative relationship graphs.
- [ ] Policy impact research dashboards.
- [ ] Advanced fiscal and budget analysis.
- [ ] Improved historical legislative exploration.
- [ ] Personalized bill and policy alerts.
- [ ] Exportable legislative research reports.
- [ ] Automated data-quality monitoring.
- [ ] Expanded transparency and source-verification tools.

These are planned directions, not claims about currently deployed functionality.

---

# 🤝 17. Contributing

Contributions, suggestions, bug reports and improvements are welcome.

### Contribution workflow

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test the frontend and backend.
5. Submit a pull request.

```bash
git checkout -b feature/your-feature-name

git add .

git commit -m "Add: your feature description"

git push origin feature/your-feature-name
```

Please keep contributions focused, document new environment variables and avoid committing credentials or generated files.

---

# 📜 18. License

This project is distributed under the MIT License.

See the `LICENSE` file for applicable terms.

Government datasets and external APIs remain subject to their respective source terms and usage policies.

---

# 👨‍💻 19. Project

**CivicLens AI**

Built to explore how artificial intelligence, government data and modern software engineering can make democratic institutions more understandable and accessible.

**Developer:** Ayush Aryaman

**GitHub:** [Ayushcodes-hub](https://github.com/Ayushcodes-hub)

---

<p align="center">
  <a href="https://civiclens-liart.vercel.app/">
    <img src="https://img.shields.io/badge/EXPLORE_CIVICLENS-Launch_Application-2563EB?style=for-the-badge" alt="Launch CivicLens"/>
  </a>
  <a href="https://civiclens-api-03fw.onrender.com/docs">
    <img src="https://img.shields.io/badge/EXPLORE_API-Open_Swagger-16A34A?style=for-the-badge" alt="Explore API"/>
  </a>
</p>

<p align="center">
  <b>Understand legislation. Explore democracy. Make information accessible.</b>
</p>

<p align="center">
  Made with ❤️ and technology for civic transparency.
</p>
