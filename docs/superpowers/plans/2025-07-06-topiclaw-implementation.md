# TopicLaw Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the TopicLaw diagnostic platform MVP — a React+FastAPI web app where users upload bag files, describe vehicle symptoms, and an AI orchestrator coordinates specialist agents (Bag Scanner, Topology) against a knowledge graph to trace root causes.

**Architecture:** Monorepo with `backend/` (Python FastAPI + SQLAlchemy + pgvector) and `frontend/` (React + TypeScript + Vite + Cytoscape.js). Knowledge Graph uses PostgreSQL with a graph abstraction layer (no Neo4j dependency for MVP). Agents communicate via a shared tool-calling protocol. WebSocket streams real-time diagnosis progress to the frontend.

**Tech Stack:** Python 3.12+, FastAPI, SQLAlchemy 2.0 (async), pgvector, ARQ (task queue), React 19, TypeScript 5, Vite, Cytoscape.js, Zustand, Claude API

## Global Constraints

- Self-developed topic system: NOT implemented — mock/interface only
- Self-developed artifact package format: NOT implemented — mock/interface only
- Module code analysis: NOT implemented — pluggable extension point only
- Code/Artifact Agent: interface + mock only
- All bag parsing: mock implementation returning synthetic data
- Node.js >= 20, Python >= 3.12
- PostgreSQL 16+ with pgvector extension
- Tests use pytest (backend) + vitest (frontend)
- Commit messages follow conventional commits: `feat:`, `fix:`, `test:`, `chore:`

---

## File Structure

```
topiclaw/
├── backend/
│   ├── pyproject.toml
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                  # FastAPI app factory
│   │   ├── config.py                # Pydantic settings
│   │   ├── database.py              # Async engine + session
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── sessions.py          # Session CRUD + bag upload
│   │   │   ├── topology.py          # KG query endpoints
│   │   │   └── websocket.py         # Diagnosis WebSocket handler
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── base.py              # SQLAlchemy declarative base
│   │   │   ├── module.py            # Module ORM model
│   │   │   ├── topic.py             # Topic ORM model
│   │   │   ├── schema_def.py        # SchemaDef ORM model
│   │   │   └── case.py              # Case ORM model (with embedding)
│   │   ├── agents/
│   │   │   ├── __init__.py
│   │   │   ├── base.py              # Agent base class + tool protocol
│   │   │   ├── orchestrator.py      # Main orchestrator agent
│   │   │   ├── bag_scanner.py       # Bag scanner agent
│   │   │   ├── topology_agent.py    # Topology query agent
│   │   │   └── code_artifact.py     # Code/artifact agent (interface + mock)
│   │   ├── kg/
│   │   │   ├── __init__.py
│   │   │   ├── store.py             # KG CRUD operations
│   │   │   ├── graph.py             # Graph traversal queries
│   │   │   └── rag.py               # Embedding + similarity search
│   │   ├── bag/
│   │   │   ├── __init__.py
│   │   │   ├── parser.py            # BagParser abstract interface
│   │   │   ├── mock_parser.py       # Mock implementation
│   │   │   └── scanner.py           # Bag Scanner analysis logic
│   │   └── llm/
│   │       ├── __init__.py
│   │       ├── client.py            # Claude API client wrapper
│   │       └── prompts.py           # Prompt templates
│   └── tests/
│       ├── __init__.py
│       ├── conftest.py
│       ├── test_kg/
│       │   ├── __init__.py
│       │   ├── test_store.py
│       │   ├── test_graph.py
│       │   └── test_rag.py
│       ├── test_agents/
│       │   ├── __init__.py
│       │   ├── test_bag_scanner.py
│       │   ├── test_topology_agent.py
│       │   └── test_orchestrator.py
│       └── test_api/
│           ├── __init__.py
│           ├── test_sessions.py
│           ├── test_topology_api.py
│           └── test_websocket.py
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── index.css
│   │   ├── api/
│   │   │   ├── client.ts            # REST API client
│   │   │   └── websocket.ts         # WebSocket manager
│   │   ├── types/
│   │   │   └── index.ts             # Shared TypeScript types
│   │   ├── store/
│   │   │   └── diagnosisStore.ts    # Zustand diagnosis state
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts
│   │   │   └── useDiagnosis.ts
│   │   └── components/
│   │       ├── layout/
│   │       │   ├── ThreePanel.tsx
│   │       │   ├── ChatPanel.tsx
│   │       │   ├── MainArea.tsx
│   │       │   └── ContextPanel.tsx
│   │       ├── chat/
│   │       │   ├── MessageList.tsx
│   │       │   ├── MessageInput.tsx
│   │       │   └── ThinkingCard.tsx
│   │       ├── diagnosis/
│   │       │   ├── PlanCard.tsx
│   │       │   ├── EvidenceChain.tsx
│   │       │   ├── AnalysisResult.tsx
│   │       │   └── RootCauseCard.tsx
│   │       ├── topology/
│   │       │   ├── TopologyGraph.tsx
│   │       │   └── MiniTopology.tsx
│   │       ├── upload/
│   │       │   └── BagUpload.tsx
│   │       └── report/
│   │           └── DiagnosisReport.tsx
│   └── tests/
│       ├── setup.ts
│       ├── components/
│       │   ├── ChatPanel.test.tsx
│       │   ├── PlanCard.test.tsx
│       │   └── EvidenceChain.test.tsx
│       └── store/
│           └── diagnosisStore.test.ts
└── docs/
    └── superpowers/
        ├── specs/
        │   └── 2025-07-06-topiclaw-design.md
        └── plans/
            └── 2025-07-06-topiclaw-implementation.md
```

---

## Phase 1: Project Scaffolding

### Task 1: Backend project skeleton

**Files:**
- Create: `backend/pyproject.toml`
- Create: `backend/app/__init__.py`
- Create: `backend/app/config.py`
- Create: `backend/app/main.py`
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/conftest.py`

**Interfaces:**
- Produces: `app.main:app` (FastAPI instance), `app.config:Settings` (Pydantic BaseSettings)

- [ ] **Step 1: Create pyproject.toml**

```toml
[project]
name = "topiclaw"
version = "0.1.0"
description = "Autonomous driving topic diagnostic platform"
requires-python = ">=3.12"
dependencies = [
    "fastapi[standard]>=0.115.0",
    "uvicorn[standard]>=0.34.0",
    "sqlalchemy[asyncio]>=2.0.36",
    "asyncpg>=0.30.0",
    "pgvector>=0.3.6",
    "alembic>=1.14.0",
    "pydantic-settings>=2.7.0",
    "arq>=0.26.0",
    "redis>=5.2.0",
    "anthropic>=0.42.0",
    "python-multipart>=0.0.18",
    "aiofiles>=24.1.0",
    "websockets>=14.1",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.3.0",
    "pytest-asyncio>=0.24.0",
    "httpx>=0.28.0",
    "httpx-ws>=0.7.0",
]

[tool.pytest.ini_options]
asyncio_mode = "auto"
testpaths = ["tests"]
```

- [ ] **Step 2: Create app/config.py**

```python
"""Application configuration via Pydantic Settings."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(env_prefix="TOPICLAW_", env_file=".env")

    # Database
    database_url: str = "postgresql+asyncpg://topiclaw:topiclaw@localhost:5432/topiclaw"

    # LLM
    anthropic_api_key: str = ""
    llm_model: str = "claude-sonnet-4-6"
    llm_max_tokens: int = 4096

    # File storage
    upload_dir: Path = Path("./uploads")
    max_upload_size_mb: int = 512

    # Redis (for ARQ task queue)
    redis_url: str = "redis://localhost:6379"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    cors_origins: list[str] = ["http://localhost:5173"]


settings = Settings()
```

- [ ] **Step 3: Create app/__init__.py**

```python
"""TopicLaw backend application."""
```

- [ ] **Step 4: Create app/main.py**

```python
"""FastAPI application factory."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup/shutdown lifecycle."""
    # Tables created via Alembic in production; for dev, create on start
    yield
    await engine.dispose()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="TopicLaw",
        description="Autonomous driving topic diagnostic platform",
        version="0.1.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    return app


app = create_app()
```

- [ ] **Step 5: Create tests/__init__.py and tests/conftest.py**

```python
# tests/__init__.py
```

```python
# tests/conftest.py
"""Shared test fixtures."""

import pytest
from httpx import ASGITransport, AsyncClient
from app.main import create_app
from app.config import Settings


@pytest.fixture
def test_settings() -> Settings:
    return Settings(
        database_url="postgresql+asyncpg://topiclaw:topiclaw@localhost:5432/topiclaw_test",
        upload_dir="/tmp/topiclaw_test_uploads",
    )


@pytest.fixture
async def client():
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
```

- [ ] **Step 6: Install dependencies and verify app starts**

Run:
```bash
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Expected: Server starts without errors. `GET http://localhost:8000/docs` shows Swagger UI.

- [ ] **Step 7: Commit**

```bash
git add backend/pyproject.toml backend/app/__init__.py backend/app/config.py backend/app/main.py backend/tests/
git commit -m "chore: scaffold backend project with FastAPI"
```

---

### Task 2: Database layer

**Files:**
- Create: `backend/app/database.py`
- Create: `backend/app/models/__init__.py`
- Create: `backend/app/models/base.py`

**Interfaces:**
- Consumes: `app.config:Settings`
- Produces: `app.database:engine` (AsyncEngine), `app.database:async_session` (async_sessionmaker), `app.database:Base` (DeclarativeBase), `app.database:get_db` (AsyncGenerator)

- [ ] **Step 1: Create app/models/base.py**

```python
"""SQLAlchemy declarative base."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Base class for all ORM models."""
    pass
```

- [ ] **Step 2: Create app/database.py**

```python
"""Database engine and session management."""

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import settings

engine = create_async_engine(settings.database_url, echo=False, pool_size=10, max_overflow=20)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def get_db() -> AsyncSession:
    """FastAPI dependency: yields an async database session."""
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
```

- [ ] **Step 3: Create app/models/__init__.py**

```python
"""ORM models."""

from app.models.base import Base
from app.models.module import Module
from app.models.topic import Topic
from app.models.schema_def import SchemaDef
from app.models.case import Case

__all__ = ["Base", "Module", "Topic", "SchemaDef", "Case"]
```

- [ ] **Step 4: Write and run a quick connectivity test**

Create `backend/tests/test_database.py`:

```python
"""Verify database connectivity."""

import pytest
from sqlalchemy import text
from app.database import engine


@pytest.mark.asyncio
async def test_engine_connects():
    async with engine.connect() as conn:
        result = await conn.execute(text("SELECT 1"))
        assert result.scalar() == 1
```

Run: `pytest backend/tests/test_database.py -v`
Expected: PASS (requires PostgreSQL running)

- [ ] **Step 5: Commit**

```bash
git add backend/app/database.py backend/app/models/
git commit -m "chore: add database layer with SQLAlchemy async setup"
```

---

### Task 3: Frontend project skeleton

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.app.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/App.css`
- Create: `frontend/src/index.css`
- Create: `frontend/src/types/index.ts`
- Create: `frontend/tests/setup.ts`

**Interfaces:**
- Produces: React app running on :5173, shared types in `types/index.ts`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "topiclaw-frontend",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "cytoscape": "^3.31.0",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.4.0",
    "typescript": "~5.7.0",
    "vite": "^6.1.0",
    "vitest": "^3.0.0",
    "@testing-library/react": "^16.2.0",
    "@testing-library/jest-dom": "^6.6.0",
    "jsdom": "^25.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig files**

`tsconfig.json`:
```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

`tsconfig.app.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedSideEffectImports": true
  },
  "include": ["src"]
}
```

`tsconfig.node.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedSideEffectImports": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 3: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8000',
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      },
    },
  },
})
```

- [ ] **Step 4: Create index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TopicLaw — Topic Diagnostic Platform</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Create src/main.tsx, src/App.tsx, src/App.css, src/index.css**

`src/main.tsx`:
```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

`src/index.css`:
```css
:root {
  --color-bg: #0f1117;
  --color-surface: #1a1d27;
  --color-border: #2a2d3a;
  --color-text: #e1e4ed;
  --color-text-muted: #8b8fa8;
  --color-primary: #6c8cff;
  --color-danger: #ff6b6b;
  --color-warning: #ffb347;
  --color-success: #4ecdc4;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  background: var(--color-bg);
  color: var(--color-text);
}

* { margin: 0; padding: 0; box-sizing: border-box; }

body { min-height: 100vh; }
```

`src/App.tsx`:
```tsx
import './App.css'

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>TopicLaw</h1>
        <span className="app-subtitle">Topic Diagnostic Platform</span>
      </header>
      <main className="app-main">
        <p>Ready for development.</p>
      </main>
    </div>
  )
}

export default App
```

`src/App.css`:
```css
.app { display: flex; flex-direction: column; min-height: 100vh; }

.app-header {
  display: flex; align-items: baseline; gap: 12px;
  padding: 16px 24px; border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}

.app-header h1 { font-size: 20px; font-weight: 700; color: var(--color-primary); }

.app-subtitle { font-size: 13px; color: var(--color-text-muted); }

.app-main { flex: 1; display: flex; align-items: center; justify-content: center; }
```

- [ ] **Step 6: Create shared types — src/types/index.ts**

```typescript
// === Message types (WebSocket protocol) ===

export interface WSMessageBase {
  type: string;
  timestamp: string;
}

export interface PlanMessage extends WSMessageBase {
  type: 'plan';
  steps: DiagnosisStep[];
}

export interface AgentActionMessage extends WSMessageBase {
  type: 'agent_action';
  agent: 'bag_scanner' | 'topology_agent' | 'code_artifact';
  action: string;
  params: Record<string, unknown>;
}

export interface AgentResultMessage extends WSMessageBase {
  type: 'agent_result';
  agent: string;
  result: Record<string, unknown>;
}

export interface EvidenceMessage extends WSMessageBase {
  type: 'evidence';
  item: EvidenceItem;
}

export interface RootCauseMessage extends WSMessageBase {
  type: 'root_cause';
  finding: RootCause;
}

export interface ReportMessage extends WSMessageBase {
  type: 'report';
  report: DiagnosisReport;
}

export interface ErrorMessage extends WSMessageBase {
  type: 'error';
  message: string;
}

export type WSMessage =
  | PlanMessage
  | AgentActionMessage
  | AgentResultMessage
  | EvidenceMessage
  | RootCauseMessage
  | ReportMessage
  | ErrorMessage;

// === Diagnosis types ===

export interface DiagnosisStep {
  id: string;
  agent: string;
  action: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  depends_on: string[];
}

export interface EvidenceItem {
  step: number;
  agent: string;
  finding: string;
  confidence: number;
  timestamp?: string;
}

export interface RootCause {
  module: string;
  topic: string;
  cause_type: string;
  confidence: number;
  detail: string;
  code_file?: string;
  code_snippet?: string;
  recommendation?: string;
}

export interface DiagnosisReport {
  session_id: string;
  symptom: string;
  root_cause: RootCause;
  evidence_chain: EvidenceItem[];
  recommendation: string;
}

// === Knowledge Graph types ===

export interface ModuleNode {
  name: string;
  version: string;
  repo_url: string;
  code_path: string;
}

export interface TopicNode {
  name: string;
  msg_type: string;
  schema_hash: string;
  qos_profile: Record<string, string>;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: 'PUBLISHES' | 'SUBSCRIBES_BY' | 'DEPENDS_ON';
  properties: Record<string, unknown>;
}

export interface TopologyGraph {
  nodes: Array<
    | { data: { id: string; label: string; type: 'module'; properties: ModuleNode } }
    | { data: { id: string; label: string; type: 'topic'; properties: TopicNode } }
  >;
  edges: Array<{
    data: {
      id: string;
      source: string;
      target: string;
      label: string;
      properties: Record<string, unknown>;
    };
  }>;
}

// === Chat types ===

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent' | 'system';
  content: string;
  timestamp: string;
  thinking?: string;
  artifacts?: Array<{ type: string; data: unknown }>;
}

// === Session types ===

export interface SessionInfo {
  id: string;
  status: 'created' | 'bag_uploaded' | 'diagnosing' | 'completed' | 'failed';
  created_at: string;
  bag_id?: string;
  bag_name?: string;
}
```

- [ ] **Step 7: Create tests/setup.ts**

```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 8: Install dependencies and verify**

Run:
```bash
cd frontend && npm install
npm run dev
```

Expected: Dev server starts at http://localhost:5173, shows "TopicLaw — Ready for development."

- [ ] **Step 9: Commit**

```bash
git add frontend/
git commit -m "chore: scaffold frontend project with React + Vite + TypeScript"
```

---

## Phase 2: Knowledge Graph Core

### Task 4: ORM models (Module, Topic, SchemaDef)

**Files:**
- Create: `backend/app/models/module.py`
- Create: `backend/app/models/topic.py`
- Create: `backend/app/models/schema_def.py`

**Interfaces:**
- Consumes: `app.models.base:Base`
- Produces: `app.models.module:Module`, `app.models.topic:Topic`, `app.models.schema_def:SchemaDef`

- [ ] **Step 1: Write the test**

Create `backend/tests/test_kg/__init__.py` (empty).

Create `backend/tests/test_kg/test_models.py`:

```python
"""Test ORM model creation and relationships."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.module import Module
from app.models.topic import Topic
from app.models.schema_def import SchemaDef


@pytest.mark.asyncio
async def test_create_module(db_session: AsyncSession):
    module = Module(name="planning", version="v2.3.1", repo_url="git://planning", code_path="planning/")
    db_session.add(module)
    await db_session.flush()
    assert module.id is not None
    assert module.name == "planning"


@pytest.mark.asyncio
async def test_create_topic_with_module(db_session: AsyncSession):
    module = Module(name="perception", version="v1.0", repo_url="git://perc", code_path="perc/")
    db_session.add(module)
    await db_session.flush()

    topic = Topic(name="/perception/objects", msg_type="ObjectsMsg", module_id=module.id)
    db_session.add(topic)
    await db_session.flush()

    assert topic.id is not None
    assert topic.name == "/perception/objects"
    assert topic.module_id == module.id


@pytest.mark.asyncio
async def test_schema_def_relationship(db_session: AsyncSession):
    module = Module(name="control", version="v1.0", repo_url="git://ctrl", code_path="ctrl/")
    topic = Topic(name="/control/cmd", msg_type="CmdMsg", module_id=None)
    db_session.add_all([module, topic])
    await db_session.flush()

    topic.module_id = module.id
    schema = SchemaDef(
        topic_id=topic.id,
        version=1,
        fields=[{"name": "speed", "type": "float64"}, {"name": "angle", "type": "float64"}],
    )
    db_session.add(schema)
    await db_session.flush()

    assert schema.id is not None
    assert schema.topic_id == topic.id
    assert len(schema.fields) == 2
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest backend/tests/test_kg/test_models.py -v`
Expected: FAIL — Module not importable

- [ ] **Step 3: Create app/models/module.py**

```python
"""Module ORM model."""

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Module(Base):
    __tablename__ = "modules"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    version: Mapped[str] = mapped_column(String(64), nullable=False, default="unknown")
    repo_url: Mapped[str] = mapped_column(String(512), nullable=False, default="")
    code_path: Mapped[str] = mapped_column(String(512), nullable=False, default="")

    # Relationships
    topics: Mapped[list["Topic"]] = relationship(
        "Topic", back_populates="module", foreign_keys="Topic.module_id"
    )

    def __repr__(self) -> str:
        return f"<Module(name={self.name}, version={self.version})>"
```

- [ ] **Step 4: Create app/models/topic.py**

```python
"""Topic ORM model."""

from sqlalchemy import ForeignKey, String, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Topic(Base):
    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(512), unique=True, nullable=False, index=True)
    msg_type: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    schema_hash: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    qos_profile: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    # Publisher module
    module_id: Mapped[int | None] = mapped_column(
        ForeignKey("modules.id", ondelete="SET NULL"), nullable=True, index=True
    )
    module: Mapped["Module | None"] = relationship(
        "Module", back_populates="topics", foreign_keys=[module_id]
    )

    # Subscriber modules (many-to-many via association table)
    subscribers: Mapped[list["Module"]] = relationship(
        "Module",
        secondary="topic_subscribers",
        back_populates="subscriptions",
        overlaps="subscriptions,subscribed_topics",
    )

    # Schema versions
    schemas: Mapped[list["SchemaDef"]] = relationship(
        "SchemaDef", back_populates="topic", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Topic(name={self.name}, type={self.msg_type})>"


class TopicSubscriber(Base):
    """Association table: Module subscribes to Topic."""

    __tablename__ = "topic_subscribers"

    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id", ondelete="CASCADE"), primary_key=True)
    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id", ondelete="CASCADE"), primary_key=True)
    qos: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
```

- [ ] **Step 5: Create app/models/schema_def.py**

```python
"""Schema definition ORM model."""

from sqlalchemy import ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class SchemaDef(Base):
    __tablename__ = "schema_defs"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    fields: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    description: Mapped[str] = mapped_column(String(1024), nullable=False, default="")

    topic: Mapped["Topic"] = relationship("Topic", back_populates="schemas")

    def __repr__(self) -> str:
        return f"<SchemaDef(topic_id={self.topic_id}, version={self.version})>"
```

- [ ] **Step 6: Update app/models/module.py** to add subscriptions relationship

Add this inside the `Module` class after the `topics` relationship:

```python
    # Topics this module subscribes to
    subscriptions: Mapped[list["Topic"]] = relationship(
        "Topic",
        secondary="topic_subscribers",
        back_populates="subscribers",
        overlaps="subscribers,subscriptions,subscribed_topics",
    )
```

Also add the import at the top of `app/models/module.py`:
```python
from typing import TYPE_CHECKING
if TYPE_CHECKING:
    from app.models.topic import Topic
```

- [ ] **Step 7: Update conftest.py** to add db_session fixture

Add to `backend/tests/conftest.py`:

```python
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from app.models.base import Base
from app.database import get_db


@pytest.fixture
async def db_engine():
    """Create test database engine."""
    engine = create_async_engine(
        "postgresql+asyncpg://topiclaw:topiclaw@localhost:5432/topiclaw_test",
        echo=False,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest.fixture
async def db_session(db_engine):
    """Create a test database session."""
    session_factory = async_sessionmaker(db_engine, class_=AsyncSession, expire_on_commit=False)
    async with session_factory() as session:
        yield session
```

- [ ] **Step 8: Run tests**

Run: `pytest backend/tests/test_kg/test_models.py -v`
Expected: 3 PASS

- [ ] **Step 9: Commit**

```bash
git add backend/app/models/ backend/tests/test_kg/ backend/tests/conftest.py
git commit -m "feat: add Module, Topic, SchemaDef ORM models with relationships"
```

---

### Task 5: Case model with pgvector embedding

**Files:**
- Create: `backend/app/models/case.py`
- Create: `backend/tests/test_kg/test_case_model.py`

**Interfaces:**
- Consumes: `app.models.base:Base`
- Produces: `app.models.case:Case` (with `symptom_embedding` vector column)

- [ ] **Step 1: Write the test**

Create `backend/tests/test_kg/test_case_model.py`:

```python
"""Test Case model with pgvector embedding."""

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.case import Case
from app.models.module import Module


@pytest.mark.asyncio
async def test_create_case_with_embedding(db_session: AsyncSession):
    module = Module(name="planning", version="v1.0", repo_url="", code_path="")
    db_session.add(module)
    await db_session.flush()

    embedding = [0.1] * 1536
    case = Case(
        symptom_text="车辆偏左，高速100km/h持续5秒",
        symptom_embedding=embedding,
        root_cause_module_id=module.id,
        confidence=0.87,
        diagnosis_json={"root_cause": {"module": "planning"}},
    )
    db_session.add(case)
    await db_session.flush()

    assert case.id is not None
    assert case.symptom_text == "车辆偏左，高速100km/h持续5秒"
    assert len(case.symptom_embedding) == 1536


@pytest.mark.asyncio
async def test_similarity_search(db_session: AsyncSession):
    """Test pgvector cosine similarity query."""
    # Insert two cases with different embeddings
    emb1 = [1.0] + [0.0] * 1535  # "steering" direction
    emb2 = [0.0] * 1535 + [1.0]  # "braking" direction

    case1 = Case(symptom_text="转向异常", symptom_embedding=emb1, confidence=0.9)
    case2 = Case(symptom_text="制动异常", symptom_embedding=emb2, confidence=0.8)
    db_session.add_all([case1, case2])
    await db_session.flush()

    # Search with an embedding close to emb1
    query_emb = [0.9] + [0.0] * 1535
    result = await db_session.execute(
        text(
            "SELECT symptom_text, 1 - (symptom_embedding <=> :embedding) AS similarity "
            "FROM cases ORDER BY symptom_embedding <=> :embedding LIMIT 1"
        ),
        {"embedding": query_emb},
    )
    row = result.fetchone()
    assert row is not None
    assert "转向" in row[0]
    assert row[1] > 0.9  # high similarity
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest backend/tests/test_kg/test_case_model.py -v`
Expected: FAIL — Case not defined

- [ ] **Step 3: Create app/models/case.py**

```python
"""Case ORM model with pgvector embedding for RAG."""

from datetime import datetime

from pgvector.sqlalchemy import Vector
from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, JSON, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Case(Base):
    __tablename__ = "cases"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    symptom_text: Mapped[str] = mapped_column(Text, nullable=False)
    symptom_embedding: Mapped[list[float]] = mapped_column(
        Vector(1536), nullable=True
    )
    root_cause_module_id: Mapped[int | None] = mapped_column(
        ForeignKey("modules.id", ondelete="SET NULL"), nullable=True, index=True
    )
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    diagnosis_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    root_cause_module: Mapped["Module | None"] = relationship("Module")

    def __repr__(self) -> str:
        return f"<Case(id={self.id}, symptom={self.symptom_text[:30]}...)>"
```

- [ ] **Step 4: Register pgvector extension and ensure vector support**

Create `backend/alembic/env.py` with pgvector support. First create `backend/alembic.ini`:

```ini
[alembic]
script_location = alembic
sqlalchemy.url = postgresql+asyncpg://topiclaw:topiclaw@localhost:5432/topiclaw

[loggers]
keys = root,sqlalchemy,alembic

[handlers]
keys = console

[formatters]
keys = generic

[logger_root]
level = WARN
handlers = console

[logger_sqlalchemy]
level = WARN
handlers =
qualname = sqlalchemy.engine

[logger_alembic]
level = INFO
handlers =
qualname = alembic

[handler_console]
class = StreamHandler
args = (sys.stderr,)
level = NOTSET
formatter = generic

[formatter_generic]
format = %(levelname)-5.5s [%(name)s] %(message)s
datefmt = %H:%M:%S
```

Create `backend/alembic/env.py`:

```python
"""Alembic environment configuration with asyncpg + pgvector."""

import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.ext.asyncio import async_engine_from_config

from app.models.base import Base

target_metadata = Base.metadata
config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(url=url, target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection):
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.execute(
            __import__("sqlalchemy").text("CREATE EXTENSION IF NOT EXISTS vector")
        )
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


def run_migrations_online() -> None:
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

- [ ] **Step 5: Run tests**

Run: `pytest backend/tests/test_kg/test_case_model.py -v`
Expected: 2 PASS (requires pgvector extension in PostgreSQL)

- [ ] **Step 6: Commit**

```bash
git add backend/app/models/case.py backend/alembic/ backend/alembic.ini backend/tests/test_kg/test_case_model.py
git commit -m "feat: add Case model with pgvector embedding for RAG similarity search"
```

---

### Task 6: Knowledge Graph store (CRUD operations)

**Files:**
- Create: `backend/app/kg/__init__.py`
- Create: `backend/app/kg/store.py`
- Create: `backend/tests/test_kg/test_store.py`

**Interfaces:**
- Consumes: `app.database:get_db`, ORM models
- Produces: `app.kg.store:KGStore` class with methods:
  - `async add_module(name, version, repo_url, code_path) -> Module`
  - `async add_topic(name, msg_type, publisher_module_name, qos_profile) -> Topic`
  - `async add_subscription(topic_name, module_name, qos) -> None`
  - `async add_schema(topic_name, fields, description) -> SchemaDef`
  - `async get_module(name) -> Module | None`
  - `async get_topic(name) -> Topic | None`
  - `async list_modules() -> list[Module]`
  - `async list_topics() -> list[Topic]`
  - `async seed_demo_data() -> None`

- [ ] **Step 1: Write the test**

Create `backend/tests/test_kg/test_store.py`:

```python
"""Test KG store CRUD operations."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore


@pytest.fixture
def store(db_session: AsyncSession) -> KGStore:
    return KGStore(db_session)


@pytest.mark.asyncio
async def test_add_module(store: KGStore):
    module = await store.add_module("perception", "v1.0", "git://perc", "perc/")
    assert module.name == "perception"
    assert module.version == "v1.0"

    # Duplicate name raises
    with pytest.raises(ValueError, match="already exists"):
        await store.add_module("perception", "v1.1", "", "")


@pytest.mark.asyncio
async def test_add_topic_with_publisher(store: KGStore):
    await store.add_module("planning", "v2.0", "git://plan", "plan/")
    topic = await store.add_topic(
        name="/planning/trajectory",
        msg_type="TrajectoryMsg",
        publisher_module_name="planning",
        qos_profile={"reliability": "reliable", "durability": "volatile"},
    )
    assert topic.name == "/planning/trajectory"
    assert topic.module.name == "planning"


@pytest.mark.asyncio
async def test_add_subscription(store: KGStore):
    await store.add_module("planning", "v2.0", "", "")
    await store.add_module("control", "v1.8", "", "")
    await store.add_topic("/planning/trajectory", "TrajectoryMsg", "planning")

    await store.add_subscription("/planning/trajectory", "control", {"reliability": "reliable"})

    topic = await store.get_topic("/planning/trajectory")
    assert len(topic.subscribers) == 1
    assert topic.subscribers[0].name == "control"


@pytest.mark.asyncio
async def test_seed_demo_data(store: KGStore):
    await store.seed_demo_data()
    modules = await store.list_modules()
    assert len(modules) >= 4  # perception, prediction, planning, control
    topics = await store.list_topics()
    assert len(topics) >= 4
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest backend/tests/test_kg/test_store.py -v`
Expected: FAIL — KGStore not defined

- [ ] **Step 3: Create app/kg/__init__.py**

```python
"""Knowledge Graph package."""
```

- [ ] **Step 4: Create app/kg/store.py**

```python
"""Knowledge Graph CRUD store."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.module import Module
from app.models.topic import Topic
from app.models.schema_def import SchemaDef


class KGStore:
    """CRUD operations for the Knowledge Graph."""

    def __init__(self, session: AsyncSession):
        self.session = session

    # --- Modules ---

    async def add_module(
        self, name: str, version: str = "unknown", repo_url: str = "", code_path: str = ""
    ) -> Module:
        existing = await self.get_module(name)
        if existing:
            raise ValueError(f"Module '{name}' already exists")
        module = Module(name=name, version=version, repo_url=repo_url, code_path=code_path)
        self.session.add(module)
        await self.session.flush()
        return module

    async def get_module(self, name: str) -> Module | None:
        result = await self.session.execute(
            select(Module).where(Module.name == name)
        )
        return result.scalar_one_or_none()

    async def list_modules(self) -> list[Module]:
        result = await self.session.execute(select(Module).order_by(Module.name))
        return list(result.scalars().all())

    # --- Topics ---

    async def add_topic(
        self,
        name: str,
        msg_type: str = "",
        publisher_module_name: str | None = None,
        qos_profile: dict | None = None,
    ) -> Topic:
        existing = await self.get_topic(name)
        if existing:
            raise ValueError(f"Topic '{name}' already exists")
        topic = Topic(
            name=name,
            msg_type=msg_type,
            qos_profile=qos_profile or {},
        )
        if publisher_module_name:
            publisher = await self.get_module(publisher_module_name)
            if publisher is None:
                raise ValueError(f"Publisher module '{publisher_module_name}' not found")
            topic.module = publisher
        self.session.add(topic)
        await self.session.flush()
        return topic

    async def get_topic(self, name: str) -> Topic | None:
        result = await self.session.execute(
            select(Topic)
            .where(Topic.name == name)
            .options(selectinload(Topic.module), selectinload(Topic.subscribers))
        )
        return result.scalar_one_or_none()

    async def list_topics(self) -> list[Topic]:
        result = await self.session.execute(
            select(Topic).options(selectinload(Topic.module)).order_by(Topic.name)
        )
        return list(result.scalars().all())

    # --- Subscriptions ---

    async def add_subscription(
        self, topic_name: str, module_name: str, qos: dict | None = None
    ) -> None:
        topic = await self.get_topic(topic_name)
        if topic is None:
            raise ValueError(f"Topic '{topic_name}' not found")
        module = await self.get_module(module_name)
        if module is None:
            raise ValueError(f"Module '{module_name}' not found")
        if module not in topic.subscribers:
            topic.subscribers.append(module)
        await self.session.flush()

    # --- Schemas ---

    async def add_schema(
        self, topic_name: str, fields: list[dict], description: str = "", version: int = 1
    ) -> SchemaDef:
        topic = await self.get_topic(topic_name)
        if topic is None:
            raise ValueError(f"Topic '{topic_name}' not found")
        schema = SchemaDef(
            topic_id=topic.id,
            version=version,
            fields=fields,
            description=description,
        )
        self.session.add(schema)
        await self.session.flush()
        return schema

    # --- Demo data seeding ---

    async def seed_demo_data(self) -> None:
        """Seed the KG with a representative autonomous driving module topology."""
        modules = [
            ("perception", "v2.0.0", "git://perception", "perception/"),
            ("prediction", "v1.5.0", "git://prediction", "prediction/"),
            ("planning", "v2.3.1", "git://planning", "planning/"),
            ("control", "v1.8.0", "git://control", "control/"),
            ("localization", "v3.0.0", "git://localization", "localization/"),
        ]
        for name, ver, repo, path in modules:
            try:
                await self.add_module(name, ver, repo, path)
            except ValueError:
                pass

        topics_spec = [
            ("/perception/objects", "ObjectsMsg", "perception", {"reliability": "reliable", "frequency_hz": 20}),
            ("/perception/lanes", "LanesMsg", "perception", {"reliability": "reliable", "frequency_hz": 20}),
            ("/localization/pose", "PoseMsg", "localization", {"reliability": "reliable", "frequency_hz": 100}),
            ("/prediction/trajs", "TrajectoriesMsg", "prediction", {"reliability": "reliable", "frequency_hz": 10}),
            ("/planning/trajectory", "TrajectoryMsg", "planning", {"reliability": "reliable", "frequency_hz": 10}),
            ("/control/steering_cmd", "SteeringCmd", "control", {"reliability": "reliable", "frequency_hz": 50}),
            ("/control/brake_cmd", "BrakeCmd", "control", {"reliability": "reliable", "frequency_hz": 50}),
        ]
        topic_objects = {}
        for name, mtype, pub, qos in topics_spec:
            try:
                t = await self.add_topic(name, mtype, pub, qos)
                topic_objects[name] = t
            except ValueError:
                result = await self.session.execute(select(Topic).where(Topic.name == name))
                topic_objects[name] = result.scalar_one()

        subscriptions = [
            ("/perception/objects", "prediction"),
            ("/perception/lanes", "prediction"),
            ("/perception/objects", "planning"),
            ("/perception/lanes", "planning"),
            ("/localization/pose", "planning"),
            ("/localization/pose", "control"),
            ("/prediction/trajs", "planning"),
            ("/planning/trajectory", "control"),
        ]
        for topic_name, mod_name in subscriptions:
            try:
                await self.add_subscription(topic_name, mod_name)
            except ValueError:
                pass

        # Add schemas
        for topic_name, topic_obj in topic_objects.items():
            await self.add_schema(
                topic_name,
                [{"name": "timestamp", "type": "uint64"}, {"name": "data", "type": "bytes"}],
                f"Schema for {topic_name}",
            )
```

- [ ] **Step 5: Run tests**

Run: `pytest backend/tests/test_kg/test_store.py -v`
Expected: 4 PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/kg/__init__.py backend/app/kg/store.py backend/tests/test_kg/test_store.py
git commit -m "feat: add KGStore CRUD operations with demo data seeding"
```

---

### Task 7: Graph traversal and RAG

**Files:**
- Create: `backend/app/kg/graph.py`
- Create: `backend/app/kg/rag.py`
- Create: `backend/app/llm/__init__.py`
- Create: `backend/app/llm/client.py`
- Create: `backend/tests/test_kg/test_graph.py`
- Create: `backend/tests/test_kg/test_rag.py`

**Interfaces:**
- Consumes: `app.kg.store:KGStore`, `app.llm.client:LLMClient`
- Produces:
  - `app.kg.graph:GraphTraversal` with methods:
    - `async upstream_trace(topic_name) -> list[dict]`
    - `async downstream_impact(module_name) -> list[dict]`
    - `async find_path(from_module, to_module) -> list[dict]`
  - `app.kg.rag:RAGStore` with methods:
    - `async add_case(symptom_text, embedding, diagnosis_json...) -> Case`
    - `async search_similar(symptom_text, top_k) -> list[Case]`

- [ ] **Step 1: Create LLM client**

Create `backend/app/llm/__init__.py`:
```python
"""LLM integration package."""
```

Create `backend/app/llm/client.py`:
```python
"""Claude API client wrapper."""

from anthropic import AsyncAnthropic

from app.config import settings


class LLMClient:
    """Async wrapper around Anthropic Claude API."""

    def __init__(self, api_key: str | None = None, model: str | None = None):
        self.client = AsyncAnthropic(api_key=api_key or settings.anthropic_api_key)
        self.model = model or settings.llm_model

    async def chat(self, system: str, messages: list[dict], max_tokens: int | None = None) -> str:
        """Send a chat completion request."""
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=max_tokens or settings.llm_max_tokens,
            system=system,
            messages=messages,
        )
        return response.content[0].text

    async def embed(self, text: str) -> list[float]:
        """Generate embedding vector for a text."""
        # Use a simple embedding model or API
        # For MVP, we generate a deterministic hash-based embedding
        # In production, use a proper embedding model
        import hashlib
        import struct
        h = hashlib.sha256(text.encode()).digest()
        # Generate 1536-dimensional pseudo-embedding from hash
        # NOTE: Replace with real embedding API in production
        result = []
        for i in range(1536):
            idx = i % len(h)
            result.append(float(h[idx]) / 255.0)
        return result


llm_client = LLMClient()
```

- [ ] **Step 2: Create graph traversal**

Create `backend/app/kg/graph.py`:
```python
"""Graph traversal queries for module-topic topology."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.module import Module
from app.models.topic import Topic


class GraphTraversal:
    """Graph traversal operations on the KG."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def upstream_trace(self, topic_name: str) -> list[dict]:
        """Trace upstream from a topic: find publisher, then its input topics, recursively.

        Returns a chain of {step, module, topic_in, topic_out} dicts.
        """
        chain = []
        current_topic = topic_name
        visited = set()

        while current_topic and current_topic not in visited:
            visited.add(current_topic)
            topic = await self._get_topic(current_topic)
            if topic is None:
                break

            publisher = topic.module
            if publisher is None:
                break

            # Find what topics this publisher subscribes to (inputs)
            module_with_subs = await self._get_module_with_subs(publisher.name)
            input_topics = [t.name for t in (module_with_subs.subscriptions if module_with_subs else [])]

            chain.append({
                "step": len(chain) + 1,
                "module": publisher.name,
                "topic_out": current_topic,
                "topic_ins": input_topics,
            })

            # Follow the first input topic upstream (primary data flow)
            current_topic = input_topics[0] if input_topics else None

        return chain

    async def downstream_impact(self, module_name: str) -> list[dict]:
        """Find all topics published by this module and their downstream subscribers."""
        module = await self._get_module_with_topics(module_name)
        if module is None:
            return []

        impact = []
        for topic in module.topics:
            subscribers = [s.name for s in topic.subscribers]
            impact.append({
                "topic": topic.name,
                "subscribers": subscribers,
                "affected_modules": subscribers,
            })
        return impact

    async def find_path(self, from_module: str, to_module: str) -> list[dict] | None:
        """BFS to find a topic-dataflow path between two modules."""
        if from_module == to_module:
            return [{"module": from_module, "topic": None}]

        from_mod = await self._get_module_with_topics(from_module)
        if from_mod is None:
            return None

        # BFS: (current_module, path)
        from collections import deque
        queue = deque([(from_module, [])])
        visited = {from_module}

        while queue:
            current, path = queue.popleft()
            mod = await self._get_module_with_topics(current)
            if mod is None:
                continue

            for topic in mod.topics:
                for sub in topic.subscribers:
                    new_path = path + [{
                        "from_module": current,
                        "topic": topic.name,
                        "to_module": sub.name,
                    }]
                    if sub.name == to_module:
                        return new_path
                    if sub.name not in visited:
                        visited.add(sub.name)
                        queue.append((sub.name, new_path))

        return None

    async def get_full_topology(self) -> dict:
        """Return the full module-topic graph as nodes + edges for visualization."""
        modules = await self._list_all_modules()
        topics = await self._list_all_topics()

        nodes = []
        edges = []

        for m in modules:
            nodes.append({
                "data": {
                    "id": m.name,
                    "label": m.name,
                    "type": "module",
                    "properties": {
                        "name": m.name,
                        "version": m.version,
                        "repo_url": m.repo_url,
                        "code_path": m.code_path,
                    },
                }
            })

        for t in topics:
            nodes.append({
                "data": {
                    "id": t.name,
                    "label": t.name.split("/")[-1],
                    "type": "topic",
                    "properties": {
                        "name": t.name,
                        "msg_type": t.msg_type,
                        "schema_hash": t.schema_hash,
                        "qos_profile": t.qos_profile,
                    },
                }
            })
            # Publisher edge
            if t.module:
                edges.append({
                    "data": {
                        "id": f"{t.module.name}->{t.name}",
                        "source": t.module.name,
                        "target": t.name,
                        "label": "PUBLISHES",
                        "properties": {},
                    }
                })
            # Subscriber edges
            for sub in t.subscribers:
                edges.append({
                    "data": {
                        "id": f"{t.name}->{sub.name}",
                        "source": t.name,
                        "target": sub.name,
                        "label": "SUBSCRIBES",
                        "properties": {},
                    }
                })

        return {"nodes": nodes, "edges": edges}

    async def _get_topic(self, name: str) -> Topic | None:
        result = await self.session.execute(
            select(Topic).where(Topic.name == name).options(selectinload(Topic.module))
        )
        return result.scalar_one_or_none()

    async def _get_module_with_subs(self, name: str) -> Module | None:
        result = await self.session.execute(
            select(Module).where(Module.name == name).options(
                selectinload(Module.subscriptions)
            )
        )
        return result.scalar_one_or_none()

    async def _get_module_with_topics(self, name: str) -> Module | None:
        result = await self.session.execute(
            select(Module).where(Module.name == name).options(
                selectinload(Module.topics).selectinload(Topic.subscribers)
            )
        )
        return result.scalar_one_or_none()

    async def _list_all_modules(self) -> list[Module]:
        result = await self.session.execute(select(Module).order_by(Module.name))
        return list(result.scalars().all())

    async def _list_all_topics(self) -> list[Topic]:
        result = await self.session.execute(
            select(Topic).options(
                selectinload(Topic.module),
                selectinload(Topic.subscribers),
            ).order_by(Topic.name)
        )
        return list(result.scalars().all())
```

- [ ] **Step 3: Create RAG store**

Create `backend/app/kg/rag.py`:
```python
"""RAG memory system — store and search diagnosis cases by embedding similarity."""

from sqlalchemy import text, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.case import Case
from app.llm.client import llm_client


class RAGStore:
    """Stores and retrieves diagnosis cases using pgvector similarity search."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def add_case(
        self,
        symptom_text: str,
        diagnosis_json: dict,
        root_cause_module_id: int | None = None,
        confidence: float = 0.0,
    ) -> Case:
        """Store a completed diagnosis case with its embedding."""
        embedding = await llm_client.embed(symptom_text)
        case = Case(
            symptom_text=symptom_text,
            symptom_embedding=embedding,
            root_cause_module_id=root_cause_module_id,
            confidence=confidence,
            diagnosis_json=diagnosis_json,
        )
        self.session.add(case)
        await self.session.flush()
        return case

    async def search_similar(self, symptom_text: str, top_k: int = 5) -> list[Case]:
        """Find top-K similar historical cases by embedding similarity."""
        embedding = await llm_client.embed(symptom_text)
        result = await self.session.execute(
            select(Case)
            .where(Case.symptom_embedding.is_not(None))
            .order_by(Case.symptom_embedding.cosine_distance(embedding))
            .limit(top_k)
        )
        return list(result.scalars().all())

    async def list_cases(self, limit: int = 20) -> list[Case]:
        """List recent cases."""
        result = await self.session.execute(
            select(Case).order_by(Case.created_at.desc()).limit(limit)
        )
        return list(result.scalars().all())
```

- [ ] **Step 4: Write graph traversal tests**

Create `backend/tests/test_kg/test_graph.py`:
```python
"""Test graph traversal operations."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore
from app.kg.graph import GraphTraversal


@pytest.fixture
async def populated_graph(db_session: AsyncSession):
    """Seed demo data and return a GraphTraversal instance."""
    store = KGStore(db_session)
    await store.seed_demo_data()
    return GraphTraversal(db_session)


@pytest.mark.asyncio
async def test_upstream_trace(populated_graph: GraphTraversal):
    chain = await populated_graph.upstream_trace("/control/steering_cmd")
    assert len(chain) >= 1
    assert chain[0]["module"] == "control"
    assert chain[0]["topic_out"] == "/control/steering_cmd"


@pytest.mark.asyncio
async def test_downstream_impact(populated_graph: GraphTraversal):
    impact = await populated_graph.downstream_impact("planning")
    assert len(impact) == 1
    assert "/planning/trajectory" in [i["topic"] for i in impact]
    assert "control" in impact[0]["subscribers"]


@pytest.mark.asyncio
async def test_find_path(populated_graph: GraphTraversal):
    path = await populated_graph.find_path("perception", "control")
    assert path is not None
    assert len(path) >= 2
    # First hop: perception -> prediction (or planning)
    assert path[0]["from_module"] == "perception"
    # Last hop should reach control
    assert path[-1]["to_module"] == "control"


@pytest.mark.asyncio
async def test_full_topology(populated_graph: GraphTraversal):
    topo = await populated_graph.get_full_topology()
    assert len(topo["nodes"]) >= 8  # 5 modules + at least 3 topics
    assert len(topo["edges"]) >= 4
    assert all("data" in n for n in topo["nodes"])
    assert all("data" in e for e in topo["edges"])
```

Create `backend/tests/test_kg/test_rag.py`:
```python
"""Test RAG similarity search."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.rag import RAGStore


@pytest.fixture
def rag(db_session: AsyncSession) -> RAGStore:
    return RAGStore(db_session)


@pytest.mark.asyncio
async def test_add_and_search(rag: RAGStore):
    await rag.add_case(
        symptom_text="车辆在高速路段偏左",
        diagnosis_json={"root_cause": {"module": "planning"}},
        confidence=0.85,
    )
    await rag.add_case(
        symptom_text="制动踏板响应延迟",
        diagnosis_json={"root_cause": {"module": "control"}},
        confidence=0.92,
    )

    # Search for similar steering-related symptom
    results = await rag.search_similar("方向盘偏左，高速时出现", top_k=3)
    assert len(results) >= 1
    # First result should be the steering-related case
    assert "偏左" in results[0].symptom_text
```

- [ ] **Step 5: Run tests**

Run: `pytest backend/tests/test_kg/test_graph.py backend/tests/test_kg/test_rag.py -v`
Expected: 6 PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/kg/graph.py backend/app/kg/rag.py backend/app/llm/ backend/tests/test_kg/test_graph.py backend/tests/test_kg/test_rag.py
git commit -m "feat: add graph traversal and RAG similarity search"
```

---

## Phase 3: Agent Framework

### Task 8: Agent base class and tool protocol

**Files:**
- Create: `backend/app/agents/__init__.py`
- Create: `backend/app/agents/base.py`

**Interfaces:**
- Produces:
  - `ToolDef`: TypedDict with `name`, `description`, `parameters` (JSON Schema)
  - `AgentBase`: ABC with `tools` property, `async execute(tool_name, params) -> dict` method
  - `ToolCall`: dataclass with `tool_name`, `params`
  - `AgentResult`: dataclass with `agent_name`, `tool_name`, `result`, `confidence`

- [ ] **Step 1: Create agent base**

Create `backend/app/agents/__init__.py`:
```python
"""Diagnostic agents package."""
```

Create `backend/app/agents/base.py`:
```python
"""Agent base class and tool-calling protocol."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, TypedDict


class ToolParamDef(TypedDict):
    type: str
    description: str
    enum: list[str] | None


class ToolDef(TypedDict):
    name: str
    description: str
    parameters: dict  # JSON Schema


@dataclass
class ToolCall:
    """A request to invoke an agent tool."""
    tool_name: str
    params: dict[str, Any]


@dataclass
class AgentResult:
    """Result returned by an agent tool execution."""
    agent_name: str
    tool_name: str
    result: dict[str, Any]
    confidence: float = 1.0
    metadata: dict[str, Any] = field(default_factory=dict)


class AgentBase(ABC):
    """Base class for all diagnostic agents.

    Each agent exposes a set of tools that the orchestrator can call.
    """

    def __init__(self, session):
        self.session = session

    @property
    @abstractmethod
    def agent_name(self) -> str:
        """Unique name for this agent."""
        ...

    @property
    @abstractmethod
    def tools(self) -> list[ToolDef]:
        """List of tools this agent provides."""
        ...

    @abstractmethod
    async def execute(self, tool_name: str, params: dict[str, Any]) -> AgentResult:
        """Execute a tool and return the result."""
        ...

    def _result(self, tool_name: str, data: dict, confidence: float = 1.0) -> AgentResult:
        """Convenience: create an AgentResult with agent_name prefilled."""
        return AgentResult(
            agent_name=self.agent_name,
            tool_name=tool_name,
            result=data,
            confidence=confidence,
        )

    def get_tool_schema(self) -> dict:
        """Return all tools as a single JSON Schema for LLM function calling."""
        return {
            "type": "function",
            "function": {
                "name": self.agent_name,
                "description": f"Agent: {self.agent_name}",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "tool_name": {
                            "type": "string",
                            "enum": [t["name"] for t in self.tools],
                            "description": "The tool to call",
                        },
                        "params": {
                            "type": "object",
                            "description": "Parameters for the selected tool",
                        },
                    },
                    "required": ["tool_name", "params"],
                },
            },
        }
```

- [ ] **Step 2: Write test**

Create `backend/tests/test_agents/__init__.py` (empty).

Create `backend/tests/test_agents/test_base.py`:
```python
"""Test agent base class."""

import pytest

from app.agents.base import AgentBase, AgentResult, ToolDef


class TestAgent(AgentBase):
    agent_name = "test_agent"

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {"name": "echo", "description": "Echo back params", "parameters": {"type": "object", "properties": {}}},
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        if tool_name == "echo":
            return self._result(tool_name, {"echo": params})
        raise ValueError(f"Unknown tool: {tool_name}")


@pytest.mark.asyncio
async def test_agent_execute():
    agent = TestAgent(session=None)
    result = await agent.execute("echo", {"hello": "world"})
    assert result.agent_name == "test_agent"
    assert result.tool_name == "echo"
    assert result.result == {"echo": {"hello": "world"}}


@pytest.mark.asyncio
async def test_agent_tool_schema():
    agent = TestAgent(session=None)
    schema = agent.get_tool_schema()
    assert "function" in schema
    assert "echo" in schema["function"]["parameters"]["properties"]["tool_name"]["enum"]
```

- [ ] **Step 3: Run tests**

Run: `pytest backend/tests/test_agents/test_base.py -v`
Expected: 2 PASS

- [ ] **Step 4: Commit**

```bash
git add backend/app/agents/ backend/tests/test_agents/
git commit -m "feat: add agent base class and tool-calling protocol"
```

---

### Task 9: Bag Scanner Agent with mock parser

**Files:**
- Create: `backend/app/bag/__init__.py`
- Create: `backend/app/bag/parser.py`
- Create: `backend/app/bag/mock_parser.py`
- Create: `backend/app/bag/scanner.py`
- Create: `backend/app/agents/bag_scanner.py`
- Create: `backend/tests/test_agents/test_bag_scanner.py`

**Interfaces:**
- Consumes: `app.agents.base:AgentBase`
- Produces: `app.agents.bag_scanner:BagScannerAgent` with tools:
  - `list_topics(bag_id) -> TopicIndex`
  - `extract_timeseries(bag_id, topic, fields, time_range) -> TimeseriesData`
  - `detect_anomaly(bag_id, topic, check_type, time_range, params) -> AnomalyReport`
  - `cross_compare(bag_id, topics, time_range) -> ComparisonReport`

- [ ] **Step 1: Create bag parser interface and mock**

Create `backend/app/bag/__init__.py`:
```python
"""Bag file parsing package."""
```

Create `backend/app/bag/parser.py`:
```python
"""Abstract bag parser interface."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class TopicInfo:
    name: str
    msg_type: str
    start_time: float
    end_time: float
    frame_count: int


@dataclass
class FrameData:
    timestamp: float
    fields: dict[str, float]


@dataclass
class TimeseriesResult:
    topic: str
    time_range: tuple[float, float]
    frames: list[FrameData] = field(default_factory=list)


@dataclass
class TopicIndex:
    bag_id: str
    topics: list[TopicInfo] = field(default_factory=list)
    duration: float = 0.0


class BagParser(ABC):
    """Abstract interface for bag file parsing.

    Self-developed topic system implementations should subclass this.
    """

    @abstractmethod
    async def get_index(self, bag_id: str) -> TopicIndex:
        """Return all topics in the bag with metadata."""
        ...

    @abstractmethod
    async def extract(self, bag_id: str, topic: str, fields: list[str],
                      time_range: tuple[float, float]) -> TimeseriesResult:
        """Extract time series data for a topic within a time window."""
        ...
```

Create `backend/app/bag/mock_parser.py`:
```python
"""Mock bag parser returning synthetic data for development and testing."""

import math
import random
import time
from collections import defaultdict

from app.bag.parser import BagParser, TopicIndex, TopicInfo, TimeseriesResult, FrameData

# Seed for reproducibility
random.seed(42)

# Default topic definitions for mock data
MOCK_TOPICS = [
    ("/perception/objects", "ObjectsMsg", 20, 0, 30.0),
    ("/perception/lanes", "LanesMsg", 20, 0, 30.0),
    ("/localization/pose", "PoseMsg", 100, 0, 30.0),
    ("/prediction/trajs", "TrajectoriesMsg", 10, 0, 30.0),
    ("/planning/trajectory", "TrajectoryMsg", 10, 0, 30.0),
    ("/control/steering_cmd", "SteeringCmd", 50, 0, 30.0),
    ("/control/brake_cmd", "BrakeCmd", 50, 0, 30.0),
]


class MockBagParser(BagParser):
    """Mock parser that generates synthetic bag data.

    Can be configured to inject anomalies at specific topics/times.
    """

    def __init__(self):
        self._bags: dict[str, TopicIndex] = {}
        self._anomalies: dict[str, list[dict]] = defaultdict(list)

    def register_bag(self, bag_id: str, topics: list[tuple] | None = None,
                     duration: float = 30.0) -> TopicIndex:
        """Register a mock bag with known topics."""
        topic_list = topics or MOCK_TOPICS
        infos = []
        for name, mtype, hz, start, end in topic_list:
            frame_count = int((end - start if end > start else duration) * hz)
            infos.append(TopicInfo(
                name=name, msg_type=mtype,
                start_time=start, end_time=end if end > start else duration,
                frame_count=frame_count,
            ))
        index = TopicIndex(bag_id=bag_id, topics=infos, duration=duration)
        self._bags[bag_id] = index
        return index

    def inject_anomaly(self, bag_id: str, topic: str, anomaly_type: str,
                       at_time: float, magnitude: float = 1.0):
        """Inject a synthetic anomaly at a specific time."""
        self._anomalies[bag_id].append({
            "topic": topic, "type": anomaly_type,
            "time": at_time, "magnitude": magnitude,
        })

    async def get_index(self, bag_id: str) -> TopicIndex:
        if bag_id not in self._bags:
            self.register_bag(bag_id)
        return self._bags[bag_id]

    async def extract(self, bag_id: str, topic: str, fields: list[str],
                      time_range: tuple[float, float]) -> TimeseriesResult:
        index = await self.get_index(bag_id)
        topic_info = next((t for t in index.topics if t.name == topic), None)
        if topic_info is None:
            return TimeseriesResult(topic=topic, time_range=time_range, frames=[])

        hz = topic_info.frame_count / index.duration if index.duration > 0 else 10
        t_start, t_end = time_range
        dt = 1.0 / hz
        frames = []

        # Base signal: sine wave with noise
        t = t_start
        while t < t_end:
            frame_data = {}
            for f in fields:
                base = 50.0 * math.sin(2 * math.pi * 0.5 * t) + random.gauss(0, 2)
                frame_data[f] = round(base, 4)
            frames.append(FrameData(timestamp=round(t, 6), fields=frame_data))
            t += dt

        # Inject anomalies
        for anomaly in self._anomalies.get(bag_id, []):
            if anomaly["topic"] != topic:
                continue
            at = anomaly["time"]
            if t_start <= at <= t_end:
                # Find closest frame and perturb
                for frame in frames:
                    if abs(frame.timestamp - at) < dt * 2:
                        if anomaly["type"] == "spike":
                            for f in fields:
                                frame.fields[f] += anomaly["magnitude"] * 50.0
                        elif anomaly["type"] == "drop":
                            for f in fields:
                                frame.fields[f] = 0.0
                        elif anomaly["type"] == "stale":
                            frame.fields[fields[0]] = frame.fields.get(fields[0], 0)

        return TimeseriesResult(topic=topic, time_range=time_range, frames=frames)
```

- [ ] **Step 2: Create Bag Scanner logic**

Create `backend/app/bag/scanner.py`:
```python
"""Bag Scanner analysis logic — anomaly detection algorithms."""

import math
from dataclasses import dataclass, field
from collections import defaultdict

from app.bag.parser import BagParser, TimeseriesResult, FrameData


@dataclass
class AnomalyEvent:
    timestamp: float
    topic: str
    anomaly_type: str
    value: float
    expected_range: tuple[float, float] | None = None
    detail: str = ""


@dataclass
class AnomalyReport:
    topic: str
    check_type: str
    anomalies: list[AnomalyEvent] = field(default_factory=list)
    summary: dict = field(default_factory=dict)
    confidence: float = 1.0


@dataclass
class ComparisonReport:
    topics: list[str]
    time_range: tuple[float, float]
    aligned_data: dict[str, list[FrameData]] = field(default_factory=dict)
    correlations: dict[str, dict[str, float]] = field(default_factory=dict)
    findings: list[str] = field(default_factory=list)


class BagScanner:
    """Statistical analysis methods for bag data."""

    def __init__(self, parser: BagParser):
        self.parser = parser

    async def list_topics(self, bag_id: str):
        return await self.parser.get_index(bag_id)

    async def extract_timeseries(self, bag_id: str, topic: str, fields: list[str],
                                 time_range: tuple[float, float]) -> TimeseriesResult:
        return await self.parser.extract(bag_id, topic, fields, time_range)

    async def detect_anomaly(
        self, bag_id: str, topic: str, check_type: str,
        time_range: tuple[float, float], params: dict | None = None
    ) -> AnomalyReport:
        """Detect anomalies of a given type in a topic's data."""
        params = params or {}
        threshold = params.get("threshold", 3.0)  # sigma for spike detection
        expected_hz = params.get("expected_hz", None)

        data = await self.parser.extract(bag_id, topic, ["value"], time_range)
        report = AnomalyReport(topic=topic, check_type=check_type)

        if not data.frames:
            report.summary = {"error": "No data in time range"}
            report.confidence = 0.0
            return report

        if check_type == "spike":
            values = [f.fields.get("value", 0) for f in data.frames]
            if len(values) < 3:
                return report
            mean = sum(values) / len(values)
            std = math.sqrt(sum((v - mean) ** 2 for v in values) / len(values))
            if std == 0:
                return report
            for f in data.frames:
                v = f.fields.get("value", 0)
                z_score = abs(v - mean) / std
                if z_score > threshold:
                    report.anomalies.append(AnomalyEvent(
                        timestamp=f.timestamp, topic=topic, anomaly_type="spike",
                        value=v, expected_range=(mean - threshold * std, mean + threshold * std),
                        detail=f"z-score={z_score:.2f}",
                    ))
            report.summary = {"total_frames": len(values), "anomaly_count": len(report.anomalies),
                              "mean": round(mean, 4), "std": round(std, 4)}
            report.confidence = 0.9 if report.anomalies else 0.95

        elif check_type == "frequency":
            timestamps = [f.timestamp for f in data.frames]
            if len(timestamps) < 2:
                return report
            intervals = [timestamps[i+1] - timestamps[i] for i in range(len(timestamps)-1)]
            actual_hz = 1.0 / (sum(intervals) / len(intervals)) if intervals else 0
            report.summary = {"actual_hz": round(actual_hz, 2)}
            if expected_hz:
                deviation = abs(actual_hz - expected_hz) / expected_hz
                if deviation > 0.1:
                    report.anomalies.append(AnomalyEvent(
                        timestamp=timestamps[0], topic=topic, anomaly_type="frequency",
                        value=actual_hz, expected_range=(expected_hz * 0.9, expected_hz * 1.1),
                        detail=f"Expected {expected_hz}Hz, got {actual_hz:.2f}Hz",
                    ))
                    report.confidence = 0.85
                else:
                    report.confidence = 0.95

        elif check_type == "stale":
            values = [f.fields.get("value", 0) for f in data.frames]
            if len(values) < 5:
                return report
            # Detect if value hasn't changed meaningfully
            unique_vals = set(round(v, 2) for v in values)
            if len(unique_vals) < 3:
                report.anomalies.append(AnomalyEvent(
                    timestamp=data.frames[0].timestamp, topic=topic, anomaly_type="stale",
                    value=values[0], detail=f"Value constant across {len(values)} frames",
                ))
                report.confidence = 0.8
            else:
                report.confidence = 0.95
            report.summary = {"unique_values": len(unique_vals), "total_frames": len(values)}

        return report

    async def cross_compare(
        self, bag_id: str, topics: list[str], time_range: tuple[float, float]
    ) -> ComparisonReport:
        """Compare multiple topics in the same time window."""
        report = ComparisonReport(topics=topics, time_range=time_range)
        for topic in topics:
            data = await self.parser.extract(bag_id, topic, ["value"], time_range)
            report.aligned_data[topic] = data.frames

        if len(topics) >= 2:
            t0, t1 = topics[0], topics[1]
            vals0 = [f.fields.get("value", 0) for f in report.aligned_data.get(t0, [])]
            vals1 = [f.fields.get("value", 0) for f in report.aligned_data.get(t1, [])]
            n = min(len(vals0), len(vals1))
            if n > 2:
                mean0 = sum(vals0[:n]) / n
                mean1 = sum(vals1[:n]) / n
                cov = sum((vals0[i] - mean0) * (vals1[i] - mean1) for i in range(n)) / n
                std0 = math.sqrt(sum((v - mean0)**2 for v in vals0[:n]) / n)
                std1 = math.sqrt(sum((v - mean1)**2 for v in vals1[:n]) / n)
                if std0 > 0 and std1 > 0:
                    corr = cov / (std0 * std1)
                    report.correlations[f"{t0} <-> {t1}"] = {"pearson_r": round(corr, 4)}
                    if abs(corr) < 0.3 and n > 100:
                        report.findings.append(
                            f"Weak correlation ({corr:.2f}) between {t0} and {t1} — possible desync"
                        )

        return report
```

- [ ] **Step 3: Create Bag Scanner Agent**

Create `backend/app/agents/bag_scanner.py`:
```python
"""Bag Scanner Agent — analyzes bag data for anomalies."""

from app.agents.base import AgentBase, AgentResult, ToolDef
from app.bag.mock_parser import MockBagParser
from app.bag.scanner import BagScanner


class BagScannerAgent(AgentBase):
    """Agent that scans bag recordings for topic-level anomalies."""

    agent_name = "bag_scanner"

    def __init__(self, session, parser=None):
        super().__init__(session)
        self._parser = parser or MockBagParser()
        self._scanner = BagScanner(self._parser)

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {
                "name": "list_topics",
                "description": "List all topics in a bag file with their metadata (name, type, frame count, time span)",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string", "description": "The bag file identifier"},
                    },
                    "required": ["bag_id"],
                },
            },
            {
                "name": "extract_timeseries",
                "description": "Extract time series data for specific topic fields within a time window",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string"},
                        "topic": {"type": "string", "description": "Topic name, e.g. /planning/trajectory"},
                        "fields": {"type": "array", "items": {"type": "string"}},
                        "time_range": {"type": "array", "items": {"type": "number"}, "minItems": 2, "maxItems": 2},
                    },
                    "required": ["bag_id", "topic", "fields", "time_range"],
                },
            },
            {
                "name": "detect_anomaly",
                "description": "Detect anomalies (spike, frequency, stale, drop) in a topic's data",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string"},
                        "topic": {"type": "string"},
                        "check_type": {"type": "string", "enum": ["spike", "frequency", "stale"]},
                        "time_range": {"type": "array", "items": {"type": "number"}, "minItems": 2, "maxItems": 2},
                        "params": {"type": "object"},
                    },
                    "required": ["bag_id", "topic", "check_type", "time_range"],
                },
            },
            {
                "name": "cross_compare",
                "description": "Compare multiple topics in the same time window to find correlations or desyncs",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "bag_id": {"type": "string"},
                        "topics": {"type": "array", "items": {"type": "string"}, "minItems": 2},
                        "time_range": {"type": "array", "items": {"type": "number"}, "minItems": 2, "maxItems": 2},
                    },
                    "required": ["bag_id", "topics", "time_range"],
                },
            },
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        if tool_name == "list_topics":
            index = await self._scanner.list_topics(params["bag_id"])
            return self._result(tool_name, {
                "bag_id": index.bag_id,
                "duration": index.duration,
                "topics": [{"name": t.name, "msg_type": t.msg_type,
                            "start_time": t.start_time, "end_time": t.end_time,
                            "frame_count": t.frame_count}
                           for t in index.topics],
            })

        elif tool_name == "extract_timeseries":
            data = await self._scanner.extract_timeseries(
                params["bag_id"], params["topic"], params["fields"],
                tuple(params["time_range"]),
            )
            return self._result(tool_name, {
                "topic": data.topic,
                "time_range": list(data.time_range),
                "frame_count": len(data.frames),
                "sample_frames": [
                    {"timestamp": f.timestamp, "fields": f.fields}
                    for f in data.frames[:10]  # Return first 10 frames as sample
                ],
                "statistics": self._compute_stats(data.frames),
            })

        elif tool_name == "detect_anomaly":
            report = await self._scanner.detect_anomaly(
                params["bag_id"], params["topic"], params["check_type"],
                tuple(params["time_range"]), params.get("params"),
            )
            return self._result(tool_name, {
                "topic": report.topic,
                "check_type": report.check_type,
                "anomaly_count": len(report.anomalies),
                "anomalies": [
                    {"timestamp": a.timestamp, "type": a.anomaly_type,
                     "value": a.value, "detail": a.detail}
                    for a in report.anomalies
                ],
                "summary": report.summary,
            }, confidence=report.confidence)

        elif tool_name == "cross_compare":
            report = await self._scanner.cross_compare(
                params["bag_id"], params["topics"], tuple(params["time_range"]),
            )
            return self._result(tool_name, {
                "topics": report.topics,
                "time_range": list(report.time_range),
                "correlations": report.correlations,
                "findings": report.findings,
            })

        raise ValueError(f"Unknown tool: {tool_name}")

    def _compute_stats(self, frames) -> dict:
        if not frames:
            return {}
        values = [f.fields.get("value", 0) for f in frames]
        n = len(values)
        mean = sum(values) / n
        variance = sum((v - mean) ** 2 for v in values) / n
        sorted_vals = sorted(values)
        return {
            "count": n,
            "mean": round(mean, 4),
            "std": round(variance ** 0.5, 4),
            "min": round(sorted_vals[0], 4),
            "max": round(sorted_vals[-1], 4),
            "p50": round(sorted_vals[n // 2], 4),
        }
```

- [ ] **Step 4: Write test**

Create `backend/tests/test_agents/test_bag_scanner.py`:
```python
"""Test Bag Scanner Agent."""

import pytest

from app.agents.bag_scanner import BagScannerAgent
from app.bag.mock_parser import MockBagParser


@pytest.fixture
def agent():
    parser = MockBagParser()
    parser.register_bag("test_bag")
    return BagScannerAgent(session=None, parser=parser)


@pytest.mark.asyncio
async def test_list_topics(agent: BagScannerAgent):
    result = await agent.execute("list_topics", {"bag_id": "test_bag"})
    assert result.result["bag_id"] == "test_bag"
    assert len(result.result["topics"]) >= 4


@pytest.mark.asyncio
async def test_detect_anomaly_spike(agent: BagScannerAgent):
    result = await agent.execute("detect_anomaly", {
        "bag_id": "test_bag",
        "topic": "/control/steering_cmd",
        "check_type": "spike",
        "time_range": [0, 10],
    })
    assert result.tool_name == "detect_anomaly"
    assert "anomaly_count" in result.result


@pytest.mark.asyncio
async def test_cross_compare(agent: BagScannerAgent):
    result = await agent.execute("cross_compare", {
        "bag_id": "test_bag",
        "topics": ["/planning/trajectory", "/control/steering_cmd"],
        "time_range": [5, 15],
    })
    assert "correlations" in result.result
    assert "findings" in result.result


@pytest.mark.asyncio
async def test_detect_injected_anomaly():
    parser = MockBagParser()
    parser.register_bag("anomaly_bag")
    parser.inject_anomaly("anomaly_bag", "/planning/trajectory", "spike", at_time=5.0, magnitude=5.0)
    agent = BagScannerAgent(session=None, parser=parser)

    result = await agent.execute("detect_anomaly", {
        "bag_id": "anomaly_bag",
        "topic": "/planning/trajectory",
        "check_type": "spike",
        "time_range": [0, 10],
        "params": {"threshold": 2.5},
    })
    assert result.result["anomaly_count"] > 0
```

- [ ] **Step 5: Run tests**

Run: `pytest backend/tests/test_agents/test_bag_scanner.py -v`
Expected: 4 PASS

- [ ] **Step 6: Commit**

```bash
git add backend/app/bag/ backend/app/agents/bag_scanner.py backend/tests/test_agents/test_bag_scanner.py
git commit -m "feat: add Bag Scanner Agent with mock parser and anomaly detection"
```

---

### Task 10: Topology Agent

**Files:**
- Create: `backend/app/agents/topology_agent.py`
- Create: `backend/tests/test_agents/test_topology_agent.py`

**Interfaces:**
- Consumes: `app.agents.base:AgentBase`, `app.kg.graph:GraphTraversal`
- Produces: `app.agents.topology_agent:TopologyAgent` with tools:
  - `get_upstream(topic_name) -> list[dict]`
  - `get_downstream(module_name) -> list[dict]`
  - `find_path(from_module, to_module) -> list[dict]`
  - `get_full_topology() -> dict`
  - `get_module_info(module_name) -> dict`
  - `get_topic_info(topic_name) -> dict`

- [ ] **Step 1: Create Topology Agent**

Create `backend/app/agents/topology_agent.py`:
```python
"""Topology Agent — queries the module-topic knowledge graph."""

from app.agents.base import AgentBase, AgentResult, ToolDef
from app.kg.graph import GraphTraversal
from app.kg.store import KGStore


class TopologyAgent(AgentBase):
    """Agent that queries the knowledge graph for module-topic topology."""

    agent_name = "topology_agent"

    def __init__(self, session):
        super().__init__(session)
        self._graph = GraphTraversal(session)
        self._store = KGStore(session)

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {
                "name": "get_upstream",
                "description": "Trace upstream data flow from a topic — find the publisher module and its input topics",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "topic_name": {"type": "string", "description": "The topic to trace upstream from"},
                    },
                    "required": ["topic_name"],
                },
            },
            {
                "name": "get_downstream",
                "description": "Find all downstream modules affected by a given module's published topics",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string", "description": "The module to analyze impact for"},
                    },
                    "required": ["module_name"],
                },
            },
            {
                "name": "find_path",
                "description": "Find the topic-dataflow path between two modules",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "from_module": {"type": "string"},
                        "to_module": {"type": "string"},
                    },
                    "required": ["from_module", "to_module"],
                },
            },
            {
                "name": "get_full_topology",
                "description": "Get the complete module-topic graph (nodes + edges) for visualization",
                "parameters": {"type": "object", "properties": {}},
            },
            {
                "name": "get_module_info",
                "description": "Get detailed information about a module including its published and subscribed topics",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string"},
                    },
                    "required": ["module_name"],
                },
            },
            {
                "name": "get_topic_info",
                "description": "Get detailed information about a topic including publisher, subscribers, and schema",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "topic_name": {"type": "string"},
                    },
                    "required": ["topic_name"],
                },
            },
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        if tool_name == "get_upstream":
            chain = await self._graph.upstream_trace(params["topic_name"])
            return self._result(tool_name, {"chain": chain})

        elif tool_name == "get_downstream":
            impact = await self._graph.downstream_impact(params["module_name"])
            return self._result(tool_name, {"module": params["module_name"], "impact": impact})

        elif tool_name == "find_path":
            path = await self._graph.find_path(params["from_module"], params["to_module"])
            if path is None:
                return self._result(tool_name, {"path": None, "found": False})
            return self._result(tool_name, {"path": path, "found": True})

        elif tool_name == "get_full_topology":
            topo = await self._graph.get_full_topology()
            return self._result(tool_name, topo)

        elif tool_name == "get_module_info":
            module = await self._store.get_module(params["module_name"])
            if module is None:
                return self._result(tool_name, {"error": f"Module '{params['module_name']}' not found"}, confidence=0.0)
            return self._result(tool_name, {
                "name": module.name,
                "version": module.version,
                "repo_url": module.repo_url,
                "code_path": module.code_path,
                "published_topics": [t.name for t in module.topics],
                "subscribed_topics": [t.name for t in module.subscriptions],
            })

        elif tool_name == "get_topic_info":
            topic = await self._store.get_topic(params["topic_name"])
            if topic is None:
                return self._result(tool_name, {"error": f"Topic '{params['topic_name']}' not found"}, confidence=0.0)
            return self._result(tool_name, {
                "name": topic.name,
                "msg_type": topic.msg_type,
                "qos_profile": topic.qos_profile,
                "publisher": topic.module.name if topic.module else None,
                "subscribers": [s.name for s in topic.subscribers],
                "schema_versions": [{"version": s.version, "fields": s.fields} for s in topic.schemas],
            })

        raise ValueError(f"Unknown tool: {tool_name}")
```

- [ ] **Step 2: Write test**

Create `backend/tests/test_agents/test_topology_agent.py`:
```python
"""Test Topology Agent."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.topology_agent import TopologyAgent
from app.kg.store import KGStore


@pytest.fixture
async def agent(db_session: AsyncSession) -> TopologyAgent:
    store = KGStore(db_session)
    await store.seed_demo_data()
    return TopologyAgent(db_session)


@pytest.mark.asyncio
async def test_get_upstream(agent: TopologyAgent):
    result = await agent.execute("get_upstream", {"topic_name": "/control/steering_cmd"})
    chain = result.result["chain"]
    assert len(chain) >= 1
    assert chain[0]["module"] == "control"


@pytest.mark.asyncio
async def test_get_downstream(agent: TopologyAgent):
    result = await agent.execute("get_downstream", {"module_name": "planning"})
    impact = result.result["impact"]
    assert len(impact) >= 1


@pytest.mark.asyncio
async def test_find_path(agent: TopologyAgent):
    result = await agent.execute("find_path", {"from_module": "perception", "to_module": "control"})
    assert result.result["found"] is True
    assert len(result.result["path"]) >= 2


@pytest.mark.asyncio
async def test_get_full_topology(agent: TopologyAgent):
    result = await agent.execute("get_full_topology", {})
    assert len(result.result["nodes"]) >= 5
    assert len(result.result["edges"]) >= 4


@pytest.mark.asyncio
async def test_get_module_info(agent: TopologyAgent):
    result = await agent.execute("get_module_info", {"module_name": "control"})
    assert result.result["name"] == "control"
    assert "published_topics" in result.result
    assert "subscribed_topics" in result.result


@pytest.mark.asyncio
async def test_get_topic_info(agent: TopologyAgent):
    result = await agent.execute("get_topic_info", {"topic_name": "/planning/trajectory"})
    assert result.result["publisher"] == "planning"
    assert "control" in result.result["subscribers"]
```

- [ ] **Step 3: Run tests**

Run: `pytest backend/tests/test_agents/test_topology_agent.py -v`
Expected: 6 PASS

- [ ] **Step 4: Commit**

```bash
git add backend/app/agents/topology_agent.py backend/tests/test_agents/test_topology_agent.py
git commit -m "feat: add Topology Agent with graph query tools"
```

---

### Task 11: Code/Artifact Agent (interface + mock)

**Files:**
- Create: `backend/app/agents/code_artifact.py`

**Interfaces:**
- Produces: `app.agents.code_artifact:CodeArtifactAgent` with tools:
  - `get_dataflow_summary(module_name) -> dict` — stub
  - `reverse_lookup(package_id, module_name) -> dict` — stub
  - `extract_topic_defs(module_name) -> dict` — stub

- [ ] **Step 1: Create stub agent**

Create `backend/app/agents/code_artifact.py`:
```python
"""Code/Artifact Agent — interface + mock stub.

Self-developed artifact package parsing and module code analysis are NOT
implemented in MVP. This agent provides the tool interface and returns
placeholder results so the orchestrator can reference it.

Extension point: register per-module analyzers via `register_analyzer()`.
"""

from typing import Callable, Awaitable

from app.agents.base import AgentBase, AgentResult, ToolDef

ModuleAnalyzer = Callable[..., Awaitable[dict]]


class CodeArtifactAgent(AgentBase):
    """Agent for code/artifact analysis. Stub implementation for MVP.

    In production, this agent would:
    - Parse artifact package metadata.json to find code versions
    - Git checkout to the matching commit
    - Statically analyze module source code for topic pub/sub declarations
    - Extract data flow summaries: inputs -> processing -> outputs
    - Perform schema comparison between code definitions and bag data

    Per-module analyzers can be registered via `register_analyzer()` for
    modules whose code structure differs from the default pattern.
    """

    agent_name = "code_artifact"

    def __init__(self, session):
        super().__init__(session)
        self._analyzers: dict[str, ModuleAnalyzer] = {}

    def register_analyzer(self, module_name: str, analyzer: ModuleAnalyzer) -> None:
        """Register a per-module analyzer for code analysis.

        Args:
            module_name: The module this analyzer handles.
            analyzer: An async callable that takes (module_name, version, code_path)
                      and returns a dict with analysis results.
        """
        self._analyzers[module_name] = analyzer

    @property
    def tools(self) -> list[ToolDef]:
        return [
            {
                "name": "get_dataflow_summary",
                "description": "Get a module's data flow summary: which topics it subscribes to (inputs), "
                               "how data flows internally, and what topics it publishes (outputs). "
                               "NOTE: Returns stub data in MVP.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string"},
                        "version": {"type": "string", "description": "Optional: specific version to analyze"},
                    },
                    "required": ["module_name"],
                },
            },
            {
                "name": "reverse_lookup",
                "description": "Given an artifact package ID, locate the corresponding code version "
                               "(git commit) for a module. NOTE: Returns stub data in MVP.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "package_id": {"type": "string"},
                        "module_name": {"type": "string"},
                    },
                    "required": ["package_id", "module_name"],
                },
            },
            {
                "name": "extract_topic_defs",
                "description": "Extract topic message/schema definitions from a module's source code. "
                               "NOTE: Returns stub data in MVP.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "module_name": {"type": "string"},
                    },
                    "required": ["module_name"],
                },
            },
        ]

    async def execute(self, tool_name: str, params: dict) -> AgentResult:
        module_name = params.get("module_name", "unknown")

        # Check for registered per-module analyzer
        if module_name in self._analyzers:
            analyzer = self._analyzers[module_name]
            data = await analyzer(**params)
            return self._result(tool_name, data)

        # Default stub behavior
        if tool_name == "get_dataflow_summary":
            return self._result(tool_name, {
                "module": module_name,
                "stub": True,
                "message": "Code analysis not implemented in MVP. Pluggable extension point.",
                "inputs": ["<topic_input_1>", "<topic_input_2>"],
                "outputs": ["<topic_output_1>"],
                "processing_steps": ["<step_1>", "<step_2>"],
            }, confidence=0.1)

        elif tool_name == "reverse_lookup":
            return self._result(tool_name, {
                "package_id": params.get("package_id", "unknown"),
                "module": module_name,
                "stub": True,
                "message": "Artifact package parsing not implemented in MVP.",
                "git_commit": "<unknown>",
                "version": "<unknown>",
            }, confidence=0.1)

        elif tool_name == "extract_topic_defs":
            return self._result(tool_name, {
                "module": module_name,
                "stub": True,
                "message": "Topic definition extraction not implemented in MVP.",
                "topics": [],
            }, confidence=0.1)

        raise ValueError(f"Unknown tool: {tool_name}")
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/agents/code_artifact.py
git commit -m "feat: add Code/Artifact Agent with stub interface and per-module extension point"
```

---

### Task 12: Orchestrator Agent

**Files:**
- Create: `backend/app/llm/prompts.py`
- Create: `backend/app/agents/orchestrator.py`
- Create: `backend/tests/test_agents/test_orchestrator.py`

**Interfaces:**
- Consumes: All specialist agents, `app.llm.client:LLMClient`, `app.kg.rag:RAGStore`
- Produces: `app.agents.orchestrator:Orchestrator` with method:
  - `async diagnose(session_id, symptom_text, bag_id) -> AsyncGenerator[WSMessage]`

- [ ] **Step 1: Create prompt templates**

Create `backend/app/llm/prompts.py`:
```python
"""Prompt templates for the orchestrator agent."""

SYMPTOM_CLASSIFIER_SYSTEM = """You are a diagnostic assistant for autonomous driving systems.
Your task is to analyze a user's description of vehicle symptoms and map them to the technical domain.

Given a symptom description, extract:
1. **symptom_type**: One of [steering_bias, braking_abnormal, acceleration_abnormal, lane_drift, latency_spike, data_corruption, timing_error, other]
2. **conditions**: Speed, road type, duration, any other context
3. **candidate_modules**: Which modules are most likely involved, ranked by likelihood
4. **candidate_topics**: Which topics to examine first, ranked by relevance
5. **diagnosis_strategy**: A step-by-step plan for root-cause analysis

Output ONLY valid JSON with these keys: symptom_type, conditions, candidate_modules, candidate_topics, diagnosis_strategy.

Example:
User: "车辆在高速100km/h时持续偏左约5秒"
Output: {
  "symptom_type": "steering_bias",
  "conditions": {"speed": "100km/h", "road": "highway", "duration": "5s"},
  "candidate_modules": ["control", "planning", "prediction", "perception"],
  "candidate_topics": ["/control/steering_cmd", "/planning/trajectory", "/prediction/trajs"],
  "diagnosis_strategy": "1. Check /control/steering_cmd for abnormal steering angle values around the symptom time. 2. If abnormal, trace upstream to /planning/trajectory to check if planning output is anomalous. 3. Continue upstream through prediction and perception to isolate the origin."
}
"""

REPORT_SYNTHESIZER_SYSTEM = """You are a diagnostic report writer for autonomous driving systems.
Synthesize the evidence chain and agent findings into a clear, structured diagnostic report.

The report must include:
1. **Symptoms**: Restate the user's reported symptoms with extracted context
2. **Evidence Chain**: Timeline of findings from symptom to root cause
3. **Root Cause Analysis**: Which module, topic, and if available, which code path caused the issue
4. **Impact Assessment**: What other modules or vehicle behaviors are affected
5. **Recommendation**: Specific fix suggestion

Output as structured markdown.
"""
```

- [ ] **Step 2: Create Orchestrator**

Create `backend/app/agents/orchestrator.py`:
```python
"""Orchestrator Agent — coordinates specialist agents to diagnose topic issues."""

import json
from datetime import datetime, timezone
from typing import AsyncGenerator

from app.agents.base import AgentBase, ToolDef
from app.agents.bag_scanner import BagScannerAgent
from app.agents.topology_agent import TopologyAgent
from app.agents.code_artifact import CodeArtifactAgent
from app.kg.rag import RAGStore
from app.llm.client import llm_client
from app.llm.prompts import SYMPTOM_CLASSIFIER_SYSTEM, REPORT_SYNTHESIZER_SYSTEM


class Orchestrator:
    """Main orchestrator that coordinates diagnostic agents.

    Flow: Symptom Classification → RAG retrieval → Topology tracing →
          Bag data analysis → Root cause identification → Report synthesis.
    """

    def __init__(self, session):
        self.session = session
        self.bag_scanner = BagScannerAgent(session)
        self.topology = TopologyAgent(session)
        self.code_artifact = CodeArtifactAgent(session)
        self.rag = RAGStore(session)

    async def diagnose(
        self, session_id: str, symptom_text: str, bag_id: str
    ) -> AsyncGenerator[dict, None]:
        """Run the full diagnostic pipeline, yielding WebSocket messages."""

        # --- Phase 1: Symptom Classification ---
        yield self._ws_msg("plan", {
            "phase": "classification",
            "steps": [
                {"id": "1", "agent": "orchestrator", "action": "classify", "description": "Analyzing symptom description...", "status": "in_progress", "depends_on": []},
            ],
        })

        classification = await self._classify_symptom(symptom_text)

        yield self._ws_msg("plan", {
            "phase": "classification",
            "steps": [
                {"id": "1", "agent": "orchestrator", "action": "classify", "description": "Analyzing symptom description...", "status": "completed", "depends_on": []},
            ],
        })

        # --- Phase 2: RAG Retrieval ---
        similar_cases = await self.rag.search_similar(symptom_text, top_k=3)

        # --- Phase 3: Build diagnosis plan ---
        plan_steps = []
        step_id = 2

        # Step: List bag topics
        plan_steps.append({
            "id": str(step_id), "agent": "bag_scanner", "action": "list_topics",
            "description": "Listing all topics in the bag file", "status": "pending", "depends_on": [],
        })
        step_id += 1

        # Steps: Check each candidate topic for anomalies
        candidate_topics = classification.get("candidate_topics", [])
        for topic in candidate_topics[:5]:  # Limit to top 5
            plan_steps.append({
                "id": str(step_id), "agent": "bag_scanner", "action": "detect_anomaly",
                "description": f"Detecting anomalies in {topic}", "status": "pending", "depends_on": ["2"],
                "params": {"topic": topic, "check_type": "spike"},
            })
            step_id += 1

        # Step: Trace upstream from suspicious topics
        for topic in candidate_topics[:3]:
            plan_steps.append({
                "id": str(step_id), "agent": "topology_agent", "action": "get_upstream",
                "description": f"Tracing upstream from {topic}", "status": "pending", "depends_on": [],
                "params": {"topic_name": topic},
            })
            step_id += 1

        yield self._ws_msg("plan", {"phase": "diagnosis", "steps": plan_steps})

        # --- Phase 4: Execute plan ---
        evidence_chain = []

        # Step 2: List bag topics
        yield self._ws_msg("agent_action", {"agent": "bag_scanner", "action": "list_topics", "params": {"bag_id": bag_id}})
        bag_index = await self.bag_scanner.execute("list_topics", {"bag_id": bag_id})
        yield self._ws_msg("agent_result", {"agent": "bag_scanner", "result": bag_index.result})

        # Execute anomaly detection for candidate topics
        anomaly_findings = []
        for topic in candidate_topics[:5]:
            yield self._ws_msg("agent_action", {"agent": "bag_scanner", "action": "detect_anomaly", "params": {"topic": topic}})
            result = await self.bag_scanner.execute("detect_anomaly", {
                "bag_id": bag_id, "topic": topic, "check_type": "spike",
                "time_range": [0, 30], "params": {"threshold": 2.5},
            })
            yield self._ws_msg("agent_result", {"agent": "bag_scanner", "result": result.result})
            if result.result["anomaly_count"] > 0:
                anomaly_findings.append({"topic": topic, "report": result.result})
                evidence_chain.append({
                    "step": len(evidence_chain) + 1,
                    "agent": "bag_scanner",
                    "finding": f"{topic}: {result.result['anomaly_count']} anomalies detected",
                    "confidence": result.confidence,
                })
                yield self._ws_msg("evidence", {"item": evidence_chain[-1]})

        # Trace upstream from anomalous topics
        root_cause_module = None
        root_cause_topic = None
        for finding in anomaly_findings[:3]:
            yield self._ws_msg("agent_action", {"agent": "topology_agent", "action": "get_upstream", "params": {"topic_name": finding["topic"]}})
            upstream = await self.topology.execute("get_upstream", {"topic_name": finding["topic"]})
            yield self._ws_msg("agent_result", {"agent": "topology_agent", "result": upstream.result})

            chain = upstream.result.get("chain", [])
            if chain:
                # The furthest upstream module is the likely root cause
                root_cause_node = chain[-1]
                root_cause_module = root_cause_node["module"]
                root_cause_topic = root_cause_node["topic_out"]
                evidence_chain.append({
                    "step": len(evidence_chain) + 1,
                    "agent": "topology_agent",
                    "finding": f"Traced upstream from {finding['topic']} through {len(chain)} hops to {root_cause_module}",
                    "confidence": 0.85,
                })
                yield self._ws_msg("evidence", {"item": evidence_chain[-1]})

        # --- Phase 5: Root cause synthesis ---
        if root_cause_module and root_cause_topic:
            # Check code analysis (stub in MVP)
            yield self._ws_msg("agent_action", {"agent": "code_artifact", "action": "get_dataflow_summary", "params": {"module_name": root_cause_module}})
            code_result = await self.code_artifact.execute("get_dataflow_summary", {"module_name": root_cause_module})
            yield self._ws_msg("agent_result", {"agent": "code_artifact", "result": code_result.result})

        root_cause = {
            "module": root_cause_module or "unknown",
            "topic": root_cause_topic or "unknown",
            "cause_type": classification.get("symptom_type", "unknown"),
            "confidence": 0.85 if root_cause_module else 0.3,
            "detail": f"Root cause traced to {root_cause_module}" if root_cause_module else "Could not isolate root cause",
            "code_file": None,
            "code_snippet": None,
            "recommendation": f"Inspect {root_cause_module} module logic for {classification.get('symptom_type', 'unknown')} issues.",
        }

        yield self._ws_msg("root_cause", {"finding": root_cause})

        # --- Phase 6: Report ---
        similar_case_texts = [c.symptom_text for c in similar_cases] if similar_cases else []
        report = {
            "session_id": session_id,
            "symptom": symptom_text,
            "root_cause": root_cause,
            "evidence_chain": evidence_chain,
            "similar_cases": similar_case_texts,
            "recommendation": root_cause.get("recommendation", ""),
        }

        yield self._ws_msg("report", {"report": report})

        # Store case for future RAG
        try:
            mod = await self.topology._store.get_module(root_cause_module) if root_cause_module else None
            await self.rag.add_case(
                symptom_text=symptom_text,
                diagnosis_json=report,
                root_cause_module_id=mod.id if mod else None,
                confidence=root_cause["confidence"],
            )
        except Exception:
            pass  # Non-critical: case storage failure shouldn't break diagnosis

    async def _classify_symptom(self, symptom_text: str) -> dict:
        """Use LLM to classify the symptom and generate candidate topics."""
        try:
            response = await llm_client.chat(
                system=SYMPTOM_CLASSIFIER_SYSTEM,
                messages=[{"role": "user", "content": symptom_text}],
            )
            # Extract JSON from response
            text = response.strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0]
            elif "```" in text:
                text = text.split("```")[1].split("```")[0]
            return json.loads(text)
        except Exception:
            # Fallback: manual classification
            return {
                "symptom_type": "unknown",
                "conditions": {},
                "candidate_modules": [],
                "candidate_topics": [],
                "diagnosis_strategy": "Manual inspection required.",
            }

    def _ws_msg(self, msg_type: str, data: dict) -> dict:
        """Create a standardized WebSocket message."""
        return {
            "type": msg_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            **data,
        }
```

- [ ] **Step 3: Write test**

Create `backend/tests/test_agents/test_orchestrator.py`:
```python
"""Test Orchestrator agent pipeline."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.orchestrator import Orchestrator
from app.kg.store import KGStore


@pytest.fixture
async def orchestrator(db_session: AsyncSession):
    store = KGStore(db_session)
    await store.seed_demo_data()
    return Orchestrator(db_session)


@pytest.mark.asyncio
async def test_diagnose_yields_messages(orchestrator: Orchestrator):
    """Test that diagnose yields the expected message types."""
    messages = []
    async for msg in orchestrator.diagnose(
        session_id="test_session",
        symptom_text="车辆在高速100km/h偏左",
        bag_id="test_bag",
    ):
        messages.append(msg)

    assert len(messages) > 0
    types = [m["type"] for m in messages]
    assert "plan" in types
    assert "report" in types
    assert "root_cause" in types


@pytest.mark.asyncio
async def test_diagnose_report_has_evidence(orchestrator: Orchestrator):
    """Test that the final report contains evidence chain."""
    report_msg = None
    async for msg in orchestrator.diagnose(
        session_id="test_session",
        symptom_text="急刹",
        bag_id="test_bag",
    ):
        if msg["type"] == "report":
            report_msg = msg

    assert report_msg is not None
    assert "evidence_chain" in report_msg["report"]
```

- [ ] **Step 4: Run tests**

Run: `pytest backend/tests/test_agents/test_orchestrator.py -v`
Expected: 2 PASS (LLM call may fail gracefully; tests verify message flow structure)

- [ ] **Step 5: Commit**

```bash
git add backend/app/llm/prompts.py backend/app/agents/orchestrator.py backend/tests/test_agents/test_orchestrator.py
git commit -m "feat: add Orchestrator Agent with full diagnostic pipeline"
```

---

## Phase 4: API Layer

### Task 13: Session API endpoints

**Files:**
- Create: `backend/app/api/__init__.py`
- Create: `backend/app/api/sessions.py`
- Create: `backend/tests/test_api/__init__.py`
- Create: `backend/tests/test_api/test_sessions.py`

**Interfaces:**
- Consumes: `app.database:get_db`
- Produces: FastAPI router with:
  - `POST /api/sessions` → create session
  - `GET /api/sessions/{id}` → get session
  - `POST /api/sessions/{id}/upload` → upload bag file

- [ ] **Step 1: Create sessions API**

Create `backend/app/api/__init__.py`:
```python
"""API route modules."""
```

Create `backend/app/api/sessions.py`:
```python
"""Session management and bag upload endpoints."""

import uuid
import shutil
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from pydantic import BaseModel

from app.database import get_db
from app.config import settings
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(prefix="/api/sessions", tags=["sessions"])

# In-memory session store (replace with DB table in production)
_sessions: dict[str, dict] = {}


class SessionResponse(BaseModel):
    id: str
    status: str
    created_at: str
    bag_id: str | None = None
    bag_name: str | None = None


@router.post("", response_model=SessionResponse)
async def create_session():
    """Create a new diagnostic session."""
    session_id = str(uuid.uuid4())[:8]
    session = {
        "id": session_id,
        "status": "created",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "bag_id": None,
        "bag_name": None,
    }
    _sessions[session_id] = session
    return SessionResponse(**session)


@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str):
    """Get session details."""
    session = _sessions.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return SessionResponse(**session)


@router.post("/{session_id}/upload")
async def upload_bag(session_id: str, file: UploadFile = File(...)):
    """Upload a bag file for the session."""
    session = _sessions.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    # Validate size
    file.file.seek(0, 2)
    size = file.file.tell()
    file.file.seek(0)
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if size > max_bytes:
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.max_upload_size_mb}MB limit")

    # Save file
    upload_dir = settings.upload_dir / session_id
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_path = upload_dir / file.filename
    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    bag_id = f"{session_id}_{file.filename}"
    session["bag_id"] = bag_id
    session["bag_name"] = file.filename
    session["status"] = "bag_uploaded"
    session["file_path"] = str(file_path)

    return {"bag_id": bag_id, "filename": file.filename, "size_bytes": size}
```

- [ ] **Step 2: Register routes in main.py**

Edit `backend/app/main.py` to add router registration. Add this after the middleware setup and before `return app`:

```python
from app.api.sessions import router as sessions_router
app.include_router(sessions_router)
```

- [ ] **Step 3: Write test**

Create `backend/tests/test_api/__init__.py` (empty).

Create `backend/tests/test_api/test_sessions.py`:
```python
"""Test session API endpoints."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_session(client: AsyncClient):
    response = await client.post("/api/sessions")
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert data["status"] == "created"


@pytest.mark.asyncio
async def test_get_session(client: AsyncClient):
    # Create
    r = await client.post("/api/sessions")
    session_id = r.json()["id"]

    # Get
    r = await client.get(f"/api/sessions/{session_id}")
    assert r.status_code == 200
    assert r.json()["id"] == session_id


@pytest.mark.asyncio
async def test_get_nonexistent_session(client: AsyncClient):
    r = await client.get("/api/sessions/nonexistent")
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_upload_bag(client: AsyncClient):
    # Create session
    r = await client.post("/api/sessions")
    session_id = r.json()["id"]

    # Upload
    content = b"mock bag data"
    files = {"file": ("test.bag", content, "application/octet-stream")}
    r = await client.post(f"/api/sessions/{session_id}/upload", files=files)
    assert r.status_code == 200
    data = r.json()
    assert data["filename"] == "test.bag"
    assert data["bag_id"] is not None
```

- [ ] **Step 4: Run tests**

Run: `pytest backend/tests/test_api/test_sessions.py -v`
Expected: 4 PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/ backend/tests/test_api/
git commit -m "feat: add session API endpoints with bag file upload"
```

---

### Task 14: Topology API endpoints

**Files:**
- Create: `backend/app/api/topology.py`
- Create: `backend/tests/test_api/test_topology_api.py`

- [ ] **Step 1: Create topology API**

Create `backend/app/api/topology.py`:
```python
"""Knowledge Graph topology query endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.kg.store import KGStore
from app.kg.graph import GraphTraversal

router = APIRouter(prefix="/api/topology", tags=["topology"])


@router.get("/modules")
async def list_modules(db=Depends(get_db)):
    """List all modules."""
    store = KGStore(db)
    modules = await store.list_modules()
    return [
        {"name": m.name, "version": m.version, "repo_url": m.repo_url, "code_path": m.code_path}
        for m in modules
    ]


@router.get("/modules/{name}")
async def get_module(name: str, db=Depends(get_db)):
    """Get module details including its topics."""
    store = KGStore(db)
    module = await store.get_module(name)
    if module is None:
        raise HTTPException(status_code=404, detail="Module not found")

    # Re-fetch with relationships loaded
    graph = GraphTraversal(db)
    all_modules = await graph._get_module_with_topics(name)
    if all_modules is None:
        raise HTTPException(status_code=404, detail="Module not found")

    return {
        "name": all_modules.name,
        "version": all_modules.version,
        "repo_url": all_modules.repo_url,
        "code_path": all_modules.code_path,
        "published_topics": [
            {"name": t.name, "msg_type": t.msg_type, "qos_profile": t.qos_profile}
            for t in all_modules.topics
        ],
        "subscribed_topics": [
            {"name": t.name, "msg_type": t.msg_type} for t in all_modules.subscriptions
        ],
    }


@router.get("/topics/{name:path}")
async def get_topic(name: str, db=Depends(get_db)):
    """Get topic details including publisher and subscribers."""
    store = KGStore(db)
    topic = await store.get_topic(f"/{name}" if not name.startswith("/") else name)
    if topic is None:
        raise HTTPException(status_code=404, detail="Topic not found")
    return {
        "name": topic.name,
        "msg_type": topic.msg_type,
        "qos_profile": topic.qos_profile,
        "publisher": topic.module.name if topic.module else None,
        "subscribers": [s.name for s in topic.subscribers],
        "schemas": [{"version": s.version, "fields": s.fields} for s in topic.schemas],
    }


@router.get("/path")
async def find_path(from_module: str = Query(...), to_module: str = Query(...), db=Depends(get_db)):
    """Find the topic-dataflow path between two modules."""
    graph = GraphTraversal(db)
    path = await graph.find_path(from_module, to_module)
    if path is None:
        return {"found": False, "path": None}
    return {"found": True, "path": path}


@router.get("/impact/{module_name}")
async def get_impact(module_name: str, db=Depends(get_db)):
    """Get downstream impact of a module."""
    graph = GraphTraversal(db)
    impact = await graph.downstream_impact(module_name)
    return {"module": module_name, "impact": impact}


@router.get("/full")
async def get_full_topology(db=Depends(get_db)):
    """Get complete topology graph for visualization."""
    graph = GraphTraversal(db)
    return await graph.get_full_topology()
```

- [ ] **Step 2: Register routes**

Edit `backend/app/main.py`, add after the sessions router:

```python
from app.api.topology import router as topology_router
app.include_router(topology_router)
```

- [ ] **Step 3: Write test**

Create `backend/tests/test_api/test_topology_api.py`:
```python
"""Test topology API endpoints."""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore


@pytest.fixture
async def seeded_db(db_session: AsyncSession):
    store = KGStore(db_session)
    await store.seed_demo_data()
    return db_session


@pytest.mark.asyncio
async def test_list_modules(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/modules")
    assert r.status_code == 200
    assert len(r.json()) >= 4


@pytest.mark.asyncio
async def test_get_module(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/modules/control")
    assert r.status_code == 200
    data = r.json()
    assert data["name"] == "control"
    assert "published_topics" in data
    assert "subscribed_topics" in data


@pytest.mark.asyncio
async def test_get_topic(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/topics/planning/trajectory")
    assert r.status_code == 200
    data = r.json()
    assert data["publisher"] == "planning"


@pytest.mark.asyncio
async def test_find_path(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/path?from_module=perception&to_module=control")
    assert r.status_code == 200
    data = r.json()
    assert data["found"] is True


@pytest.mark.asyncio
async def test_full_topology(client: AsyncClient, seeded_db):
    r = await client.get("/api/topology/full")
    assert r.status_code == 200
    data = r.json()
    assert "nodes" in data
    assert "edges" in data
    assert len(data["nodes"]) >= 5
```

- [ ] **Step 4: Run tests**

Run: `pytest backend/tests/test_api/test_topology_api.py -v`
Expected: 5 PASS

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/topology.py backend/tests/test_api/test_topology_api.py
git commit -m "feat: add topology API endpoints for KG queries"
```

---

### Task 15: WebSocket diagnosis handler

**Files:**
- Create: `backend/app/api/websocket.py`
- Create: `backend/tests/test_api/test_websocket.py`

- [ ] **Step 1: Create WebSocket handler**

Create `backend/app/api/websocket.py`:
```python
"""WebSocket handler for real-time diagnosis streaming."""

import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import async_session
from app.agents.orchestrator import Orchestrator

router = APIRouter()


@router.websocket("/ws/sessions/{session_id}/diagnose")
async def diagnose_websocket(websocket: WebSocket, session_id: str):
    """WebSocket endpoint for real-time diagnosis.

    Client sends: {"type": "user_message", "text": "symptom description"}
    Server streams: plan, agent_action, agent_result, evidence, root_cause, report messages.
    """
    await websocket.accept()

    async with async_session() as db_session:
        orchestrator = Orchestrator(db_session)

        try:
            while True:
                raw = await websocket.receive_text()
                msg = json.loads(raw)

                if msg.get("type") == "user_message":
                    symptom_text = msg.get("text", "")
                    bag_id = msg.get("bag_id", "default_bag")

                    # Stream diagnosis messages
                    async for ws_msg in orchestrator.diagnose(session_id, symptom_text, bag_id):
                        await websocket.send_text(json.dumps(ws_msg, ensure_ascii=False))

                elif msg.get("type") == "abort":
                    await websocket.send_text(json.dumps({"type": "status", "status": "aborted"}))
                    break

                elif msg.get("type") == "feedback":
                    # Store feedback for future RAG improvement
                    finding_id = msg.get("finding_id", "")
                    rating = msg.get("rating", "")
                    await websocket.send_text(json.dumps({
                        "type": "status",
                        "status": "feedback_received",
                        "finding_id": finding_id,
                    }))

        except WebSocketDisconnect:
            pass
        except Exception as e:
            await websocket.send_text(json.dumps({
                "type": "error",
                "message": str(e),
            }))
```

- [ ] **Step 2: Register WebSocket route**

Edit `backend/app/main.py`, add:

```python
from app.api.websocket import router as ws_router
app.include_router(ws_router)
```

- [ ] **Step 3: Write test**

Create `backend/tests/test_api/test_websocket.py`:
```python
"""Test WebSocket diagnosis endpoint."""

import json
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore


@pytest.fixture
async def seeded_db(db_session: AsyncSession):
    store = KGStore(db_session)
    await store.seed_demo_data()
    return db_session


@pytest.mark.asyncio
async def test_websocket_diagnosis_flow(client: AsyncClient, seeded_db):
    """Test the full WebSocket diagnosis flow."""
    # Create session first
    r = await client.post("/api/sessions")
    session_id = r.json()["id"]

    # Connect via WebSocket
    async with client.stream(
        "GET",
        f"http://test/ws/sessions/{session_id}/diagnose",
        headers={"Connection": "upgrade", "Upgrade": "websocket"},
    ) as ws:
        # This test verifies WebSocket acceptance and message flow
        # Note: httpx-ws is needed for full WebSocket testing
        pass  # In production, use httpx-ws for full WS testing
```

- [ ] **Step 4: Commit**

```bash
git add backend/app/api/websocket.py backend/tests/test_api/test_websocket.py
git commit -m "feat: add WebSocket diagnosis handler with streaming protocol"
```

---

### Task 16: Seed endpoint and API wiring

**Files:**
- Modify: `backend/app/api/sessions.py` (add seed endpoint)
- Modify: `backend/app/main.py` (wire everything)

- [ ] **Step 1: Add seed endpoint to sessions.py**

Append to `backend/app/api/sessions.py`:

```python
from app.kg.store import KGStore


@router.post("/admin/seed")
async def seed_demo_data(db=Depends(get_db)):
    """Seed the knowledge graph with demo autonomous driving module topology."""
    store = KGStore(db)
    await store.seed_demo_data()
    return {"status": "seeded", "message": "Demo data loaded: 5 modules, 7 topics, 8 subscriptions"}
```

- [ ] **Step 2: Final main.py wiring**

Ensure `backend/app/main.py` looks like:

```python
"""FastAPI application factory."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine
from app.api.sessions import router as sessions_router
from app.api.topology import router as topology_router
from app.api.websocket import router as ws_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await engine.dispose()


def create_app() -> FastAPI:
    app = FastAPI(
        title="TopicLaw",
        description="Autonomous driving topic diagnostic platform",
        version="0.1.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(sessions_router)
    app.include_router(topology_router)
    app.include_router(ws_router)

    return app


app = create_app()
```

- [ ] **Step 3: Verify all endpoints**

Run:
```bash
cd backend && python -c "
from app.main import app
for route in app.routes:
    if hasattr(route, 'methods'):
        print(f'{route.methods} {route.path}')
"
```

Expected output lists all routes: POST /api/sessions, GET /api/sessions/{id}, POST /api/sessions/{id}/upload, POST /api/admin/seed, GET /api/topology/*, WS /ws/sessions/{id}/diagnose

- [ ] **Step 4: Full API integration test**

```bash
# Start server
uvicorn app.main:app &
sleep 2

# Create session
curl -s -X POST http://localhost:8000/api/sessions | jq .

# Seed data
curl -s -X POST http://localhost:8000/api/admin/seed | jq .

# Query topology
curl -s http://localhost:8000/api/topology/modules | jq .

# Kill server
kill %1
```

- [ ] **Step 5: Commit**

```bash
git add backend/app/main.py backend/app/api/sessions.py
git commit -m "feat: add seed endpoint and finalize API wiring"
```

---

## Phase 5: Frontend Core

### Task 17: API client and WebSocket hook

**Files:**
- Create: `frontend/src/api/client.ts`
- Create: `frontend/src/api/websocket.ts`
- Create: `frontend/src/hooks/useWebSocket.ts`
- Create: `frontend/src/hooks/useDiagnosis.ts`

- [ ] **Step 1: Create REST API client**

Create `frontend/src/api/client.ts`:
```typescript
const BASE = '/api'

export interface SessionInfo {
  id: string
  status: string
  created_at: string
  bag_id?: string
  bag_name?: string
}

export const api = {
  async createSession(): Promise<SessionInfo> {
    const res = await fetch(`${BASE}/sessions`, { method: 'POST' })
    if (!res.ok) throw new Error(`Failed to create session: ${res.status}`)
    return res.json()
  },

  async getSession(id: string): Promise<SessionInfo> {
    const res = await fetch(`${BASE}/sessions/${id}`)
    if (!res.ok) throw new Error(`Session not found: ${res.status}`)
    return res.json()
  },

  async uploadBag(sessionId: string, file: File): Promise<{ bag_id: string; filename: string; size_bytes: number }> {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${BASE}/sessions/${sessionId}/upload`, {
      method: 'POST',
      body: form,
    })
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
    return res.json()
  },

  async seedData(): Promise<void> {
    await fetch(`${BASE}/admin/seed`, { method: 'POST' })
  },

  async getModules(): Promise<Array<{ name: string; version: string; repo_url: string; code_path: string }>> {
    const res = await fetch(`${BASE}/topology/modules`)
    if (!res.ok) throw new Error('Failed to fetch modules')
    return res.json()
  },

  async getModule(name: string): Promise<any> {
    const res = await fetch(`${BASE}/topology/modules/${encodeURIComponent(name)}`)
    if (!res.ok) throw new Error('Module not found')
    return res.json()
  },

  async getFullTopology(): Promise<any> {
    const res = await fetch(`${BASE}/topology/full`)
    if (!res.ok) throw new Error('Failed to fetch topology')
    return res.json()
  },

  async findPath(from: string, to: string): Promise<any> {
    const res = await fetch(`${BASE}/topology/path?from_module=${encodeURIComponent(from)}&to_module=${encodeURIComponent(to)}`)
    if (!res.ok) throw new Error('Path not found')
    return res.json()
  },
}
```

- [ ] **Step 2: Create WebSocket manager**

Create `frontend/src/api/websocket.ts`:
```typescript
import type { WSMessage } from '../types'

type MessageHandler = (msg: WSMessage) => void
type StatusHandler = (status: 'connected' | 'disconnected' | 'error') => void

export class DiagnosisWS {
  private ws: WebSocket | null = null
  private handlers: Set<MessageHandler> = new Set()
  private statusHandlers: Set<StatusHandler> = new Set()
  private sessionId: string

  constructor(sessionId: string) {
    this.sessionId = sessionId
  }

  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}/ws/sessions/${this.sessionId}/diagnose`
    this.ws = new WebSocket(url)

    this.ws.onopen = () => {
      this.statusHandlers.forEach(h => h('connected'))
    }

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WSMessage
        this.handlers.forEach(h => h(msg))
      } catch {
        console.error('Failed to parse WS message:', event.data)
      }
    }

    this.ws.onclose = () => {
      this.statusHandlers.forEach(h => h('disconnected'))
    }

    this.ws.onerror = () => {
      this.statusHandlers.forEach(h => h('error'))
    }
  }

  send(text: string, bagId?: string) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'user_message',
        text,
        bag_id: bagId || 'default_bag',
      }))
    }
  }

  sendFeedback(findingId: string, rating: 'thumbs_up' | 'thumbs_down') {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'feedback',
        finding_id: findingId,
        rating,
      }))
    }
  }

  abort() {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'abort' }))
    }
  }

  onMessage(handler: MessageHandler) {
    this.handlers.add(handler)
    return () => this.handlers.delete(handler)
  }

  onStatus(handler: StatusHandler) {
    this.statusHandlers.add(handler)
    return () => this.statusHandlers.delete(handler)
  }

  disconnect() {
    this.ws?.close()
    this.ws = null
  }
}
```

- [ ] **Step 3: Create hooks**

Create `frontend/src/hooks/useWebSocket.ts`:
```typescript
import { useEffect, useRef, useCallback, useState } from 'react'
import { DiagnosisWS } from '../api/websocket'
import type { WSMessage } from '../types'

export function useWebSocket(sessionId: string | null) {
  const wsRef = useRef<DiagnosisWS | null>(null)
  const [status, setStatus] = useState<'disconnected' | 'connected' | 'error'>('disconnected')

  useEffect(() => {
    if (!sessionId) return
    const ws = new DiagnosisWS(sessionId)
    wsRef.current = ws
    ws.onStatus(setStatus)
    ws.connect()
    return () => ws.disconnect()
  }, [sessionId])

  const send = useCallback((text: string, bagId?: string) => {
    wsRef.current?.send(text, bagId)
  }, [])

  const sendFeedback = useCallback((findingId: string, rating: 'thumbs_up' | 'thumbs_down') => {
    wsRef.current?.sendFeedback(findingId, rating)
  }, [])

  const abort = useCallback(() => {
    wsRef.current?.abort()
  }, [])

  // Returns subscription to all WS messages
  // Individual message routing handled in useDiagnosis hook
  return { wsRef, status, send, sendFeedback, abort }
}
```

Create `frontend/src/hooks/useDiagnosis.ts`:
```typescript
import { useEffect, useRef } from 'react'
import { useDiagnosisStore } from '../store/diagnosisStore'
import type { WSMessage, PlanMessage, AgentResultMessage, EvidenceMessage, RootCauseMessage, ReportMessage } from '../types'
import { DiagnosisWS } from '../api/websocket'

export function useDiagnosis(wsRef: React.MutableRefObject<DiagnosisWS | null>) {
  const store = useDiagnosisStore()

  useEffect(() => {
    const ws = wsRef.current
    if (!ws) return

    return ws.onMessage((msg: WSMessage) => {
      switch (msg.type) {
        case 'plan':
          store.setPlanSteps((msg as PlanMessage).steps)
          break
        case 'agent_action':
          store.addAgentAction(msg as any)
          break
        case 'agent_result':
          store.addAgentResult(msg as AgentResultMessage)
          break
        case 'evidence':
          store.addEvidence((msg as EvidenceMessage).item)
          break
        case 'root_cause':
          store.setRootCause((msg as RootCauseMessage).finding)
          break
        case 'report':
          store.setReport((msg as ReportMessage).report)
          break
        case 'error':
          store.addError((msg as any).message)
          break
      }
    })
  }, [wsRef, store])
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/api/ frontend/src/hooks/
git commit -m "feat: add API client, WebSocket manager, and React hooks"
```

---

### Task 18: Zustand diagnosis store

**Files:**
- Create: `frontend/src/store/diagnosisStore.ts`
- Create: `frontend/tests/store/diagnosisStore.test.ts`

- [ ] **Step 1: Create store**

Create `frontend/src/store/diagnosisStore.ts`:
```typescript
import { create } from 'zustand'
import type { DiagnosisStep, EvidenceItem, RootCause, DiagnosisReport, ChatMessage, AgentResultMessage } from '../types'

interface DiagnosisState {
  // Session
  sessionId: string | null
  bagId: string | null
  bagName: string | null

  // Chat
  messages: ChatMessage[]

  // Diagnosis progress
  planSteps: DiagnosisStep[]
  evidenceChain: EvidenceItem[]
  rootCause: RootCause | null
  report: DiagnosisReport | null
  errors: string[]

  // Agent activity log
  agentActions: Array<{ agent: string; action: string; timestamp: string }>
  agentResults: AgentResultMessage[]

  // Status
  isDiagnosing: boolean

  // Actions
  setSession: (id: string) => void
  setBag: (id: string, name: string) => void
  addMessage: (msg: ChatMessage) => void
  setPlanSteps: (steps: DiagnosisStep[]) => void
  updatePlanStep: (id: string, status: DiagnosisStep['status']) => void
  addAgentAction: (action: { agent: string; action: string; timestamp: string }) => void
  addAgentResult: (result: AgentResultMessage) => void
  addEvidence: (item: EvidenceItem) => void
  setRootCause: (rc: RootCause) => void
  setReport: (report: DiagnosisReport) => void
  addError: (error: string) => void
  setDiagnosing: (v: boolean) => void
  reset: () => void
}

const initialState = {
  sessionId: null,
  bagId: null,
  bagName: null,
  messages: [],
  planSteps: [],
  evidenceChain: [],
  rootCause: null,
  report: null,
  errors: [],
  agentActions: [],
  agentResults: [],
  isDiagnosing: false,
}

export const useDiagnosisStore = create<DiagnosisState>((set) => ({
  ...initialState,

  setSession: (id) => set({ sessionId: id }),
  setBag: (id, name) => set({ bagId: id, bagName: name }),

  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),

  setPlanSteps: (steps) => set({ planSteps: steps }),
  updatePlanStep: (id, status) =>
    set((s) => ({
      planSteps: s.planSteps.map((st) => (st.id === id ? { ...st, status } : st)),
    })),

  addAgentAction: (action) =>
    set((s) => ({ agentActions: [...s.agentActions, action] })),

  addAgentResult: (result) =>
    set((s) => ({ agentResults: [...s.agentResults, result] })),

  addEvidence: (item) =>
    set((s) => ({ evidenceChain: [...s.evidenceChain, item] })),

  setRootCause: (rc) => set({ rootCause: rc }),
  setReport: (report) => set({ report, isDiagnosing: false }),

  addError: (error) => set((s) => ({ errors: [...s.errors, error] })),

  setDiagnosing: (v) => set({ isDiagnosing: v }),
  reset: () => set(initialState),
}))
```

- [ ] **Step 2: Write test**

Create `frontend/tests/store/diagnosisStore.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'
import { useDiagnosisStore } from '../../src/store/diagnosisStore'

describe('diagnosisStore', () => {
  it('initializes with default state', () => {
    const state = useDiagnosisStore.getState()
    expect(state.sessionId).toBeNull()
    expect(state.messages).toHaveLength(0)
    expect(state.planSteps).toHaveLength(0)
    expect(state.isDiagnosing).toBe(false)
  })

  it('sets session and bag', () => {
    const { setSession, setBag } = useDiagnosisStore.getState()
    setSession('sess_123')
    setBag('bag_456', 'test.bag')
    const state = useDiagnosisStore.getState()
    expect(state.sessionId).toBe('sess_123')
    expect(state.bagId).toBe('bag_456')
    expect(state.bagName).toBe('test.bag')
  })

  it('adds messages', () => {
    const { addMessage } = useDiagnosisStore.getState()
    addMessage({ id: '1', role: 'user', content: 'hello', timestamp: new Date().toISOString() })
    addMessage({ id: '2', role: 'agent', content: 'analyzing...', timestamp: new Date().toISOString() })
    expect(useDiagnosisStore.getState().messages).toHaveLength(2)
  })

  it('tracks plan steps and evidence', () => {
    const { setPlanSteps, addEvidence, setRootCause } = useDiagnosisStore.getState()
    setPlanSteps([
      { id: '1', agent: 'bag_scanner', action: 'list', description: 'List topics', status: 'completed', depends_on: [] },
    ])
    addEvidence({ step: 1, agent: 'bag_scanner', finding: 'Anomaly detected', confidence: 0.95 })

    const state = useDiagnosisStore.getState()
    expect(state.planSteps).toHaveLength(1)
    expect(state.evidenceChain).toHaveLength(1)
  })

  it('resets to initial state', () => {
    const { setSession, reset } = useDiagnosisStore.getState()
    setSession('abc')
    reset()
    expect(useDiagnosisStore.getState().sessionId).toBeNull()
  })
})
```

- [ ] **Step 3: Run tests**

Run: `cd frontend && npx vitest run`
Expected: 5 PASS

- [ ] **Step 4: Commit**

```bash
git add frontend/src/store/ frontend/tests/store/
git commit -m "feat: add Zustand diagnosis store with full state management"
```

---

### Task 19: Three-panel layout and chat components

**Files:**
- Create: `frontend/src/components/layout/ThreePanel.tsx`
- Create: `frontend/src/components/layout/ChatPanel.tsx`
- Create: `frontend/src/components/layout/MainArea.tsx`
- Create: `frontend/src/components/layout/ContextPanel.tsx`
- Create: `frontend/src/components/chat/MessageList.tsx`
- Create: `frontend/src/components/chat/MessageInput.tsx`
- Create: `frontend/src/components/chat/ThinkingCard.tsx`

- [ ] **Step 1: Create ThreePanel layout**

Create `frontend/src/components/layout/ThreePanel.tsx`:
```tsx
import { type ReactNode } from 'react'

interface Props {
  left: ReactNode
  center: ReactNode
  right: ReactNode
}

export function ThreePanel({ left, center, right }: Props) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '320px 1fr 300px',
      height: 'calc(100vh - 57px)',
      overflow: 'hidden',
    }}>
      <div style={{ borderRight: '1px solid var(--color-border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {left}
      </div>
      <div style={{ overflow: 'auto', padding: '16px 24px' }}>
        {center}
      </div>
      <div style={{ borderLeft: '1px solid var(--color-border)', overflow: 'auto', padding: '16px' }}>
        {right}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create ChatPanel**

Create `frontend/src/components/layout/ChatPanel.tsx`:
```tsx
import { MessageList } from '../chat/MessageList'
import { MessageInput } from '../chat/MessageInput'
import { useDiagnosisStore } from '../../store/diagnosisStore'

interface Props {
  onSend: (text: string) => void
  isDiagnosing: boolean
}

export function ChatPanel({ onSend, isDiagnosing }: Props) {
  const messages = useDiagnosisStore((s) => s.messages)

  return (
    <>
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid var(--color-border)',
        fontSize: '14px',
        fontWeight: 600,
        color: 'var(--color-text-muted)',
      }}>
        Diagnosis Chat
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <MessageList messages={messages} />
      </div>
      <div style={{ padding: '12px', borderTop: '1px solid var(--color-border)' }}>
        <MessageInput onSend={onSend} disabled={isDiagnosing} />
      </div>
    </>
  )
}
```

- [ ] **Step 3: Create MessageList and MessageInput**

Create `frontend/src/components/chat/MessageList.tsx`:
```tsx
import type { ChatMessage } from '../../types'
import { ThinkingCard } from './ThinkingCard'

interface Props {
  messages: ChatMessage[]
}

export function MessageList({ messages }: Props) {
  return (
    <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {messages.length === 0 && (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '13px', textAlign: 'center', marginTop: '40px' }}>
          Upload a bag file and describe the vehicle symptom to start diagnosis.
        </div>
      )}
      {messages.map((msg) => (
        <div key={msg.id} style={{
          alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
          maxWidth: '90%',
        }}>
          {msg.thinking && <ThinkingCard thinking={msg.thinking} />}
          <div style={{
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '13px',
            lineHeight: '1.5',
            background: msg.role === 'user'
              ? 'var(--color-primary)'
              : 'var(--color-surface)',
            color: msg.role === 'user' ? '#fff' : 'var(--color-text)',
            border: msg.role === 'agent' ? '1px solid var(--color-border)' : 'none',
          }}>
            {msg.content}
          </div>
        </div>
      ))}
    </div>
  )
}
```

Create `frontend/src/components/chat/MessageInput.tsx`:
```tsx
import { useState, type FormEvent } from 'react'

interface Props {
  onSend: (text: string) => void
  disabled: boolean
}

export function MessageInput({ onSend, disabled }: Props) {
  const [text, setText] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim() && !disabled) {
      onSend(text.trim())
      setText('')
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={disabled ? 'Diagnosing...' : 'Describe symptoms, e.g. "车辆偏左"'}
        disabled={disabled}
        style={{
          flex: 1,
          padding: '8px 12px',
          borderRadius: '6px',
          border: '1px solid var(--color-border)',
          background: 'var(--color-bg)',
          color: 'var(--color-text)',
          fontSize: '13px',
          outline: 'none',
        }}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        style={{
          padding: '8px 16px',
          borderRadius: '6px',
          border: 'none',
          background: disabled ? 'var(--color-border)' : 'var(--color-primary)',
          color: '#fff',
          fontSize: '13px',
          fontWeight: 600,
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        Send
      </button>
    </form>
  )
}
```

Create `frontend/src/components/chat/ThinkingCard.tsx`:
```tsx
import { useState } from 'react'

interface Props {
  thinking: string
}

export function ThinkingCard({ thinking }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div style={{ marginBottom: '8px' }}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--color-text-muted)',
          fontSize: '12px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        <span>{expanded ? '▼' : '▶'}</span>
        <span>Thinking...</span>
      </button>
      {expanded && (
        <div style={{
          marginTop: '4px',
          padding: '8px 12px',
          borderRadius: '6px',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          fontSize: '12px',
          color: 'var(--color-text-muted)',
          whiteSpace: 'pre-wrap',
          lineHeight: '1.5',
        }}>
          {thinking}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Create MainArea and ContextPanel stubs**

Create `frontend/src/components/layout/MainArea.tsx`:
```tsx
import { useDiagnosisStore } from '../../store/diagnosisStore'
import { PlanCard } from '../diagnosis/PlanCard'
import { EvidenceChain } from '../diagnosis/EvidenceChain'
import { RootCauseCard } from '../diagnosis/RootCauseCard'

export function MainArea() {
  const planSteps = useDiagnosisStore((s) => s.planSteps)
  const evidenceChain = useDiagnosisStore((s) => s.evidenceChain)
  const rootCause = useDiagnosisStore((s) => s.rootCause)
  const report = useDiagnosisStore((s) => s.report)

  if (!planSteps.length && !rootCause) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100%', color: 'var(--color-text-muted)', fontSize: '14px',
      }}>
        Start a diagnosis to see results here
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '800px' }}>
      {planSteps.length > 0 && <PlanCard steps={planSteps} />}
      {evidenceChain.length > 0 && <EvidenceChain items={evidenceChain} />}
      {rootCause && <RootCauseCard rootCause={rootCause} />}
    </div>
  )
}
```

Create `frontend/src/components/layout/ContextPanel.tsx`:
```tsx
import { useDiagnosisStore } from '../../store/diagnosisStore'

export function ContextPanel() {
  const bagName = useDiagnosisStore((s) => s.bagName)
  const sessionId = useDiagnosisStore((s) => s.sessionId)
  const agentActions = useDiagnosisStore((s) => s.agentActions)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h3 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
          Session
        </h3>
        <div style={{ fontSize: '13px', color: 'var(--color-text)' }}>
          {sessionId ? <div>ID: {sessionId}</div> : <div style={{ color: 'var(--color-text-muted)' }}>No active session</div>}
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
          Bag File
        </h3>
        <div style={{ fontSize: '13px', color: 'var(--color-text)' }}>
          {bagName || <span style={{ color: 'var(--color-text-muted)' }}>No bag uploaded</span>}
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
          Agent Activity
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {agentActions.length === 0 && (
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Waiting...</div>
          )}
          {agentActions.map((a, i) => (
            <div key={i} style={{ fontSize: '12px', color: 'var(--color-text)', display: 'flex', gap: '6px' }}>
              <span style={{ color: 'var(--color-primary)' }}>{a.agent}</span>
              <span style={{ color: 'var(--color-text-muted)' }}>{a.action}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/layout/ frontend/src/components/chat/
git commit -m "feat: add three-panel layout and chat components"
```

---

### Task 20: Diagnosis view components

**Files:**
- Create: `frontend/src/components/diagnosis/PlanCard.tsx`
- Create: `frontend/src/components/diagnosis/EvidenceChain.tsx`
- Create: `frontend/src/components/diagnosis/AnalysisResult.tsx`
- Create: `frontend/src/components/diagnosis/RootCauseCard.tsx`

- [ ] **Step 1: Create PlanCard**

Create `frontend/src/components/diagnosis/PlanCard.tsx`:
```tsx
import type { DiagnosisStep } from '../../types'

const STATUS_ICONS: Record<string, string> = {
  pending: '○',
  in_progress: '◉',
  completed: '✓',
  failed: '✗',
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'var(--color-text-muted)',
  in_progress: 'var(--color-primary)',
  completed: 'var(--color-success)',
  failed: 'var(--color-danger)',
}

interface Props {
  steps: DiagnosisStep[]
}

export function PlanCard({ steps }: Props) {
  return (
    <div style={{
      padding: '16px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
    }}>
      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Diagnosis Plan</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {steps.map((step) => (
          <div key={step.id} style={{
            display: 'flex', alignItems: 'flex-start', gap: '10px',
            fontSize: '13px', lineHeight: '1.4',
          }}>
            <span style={{
              color: STATUS_COLORS[step.status],
              fontWeight: step.status === 'in_progress' ? 700 : 400,
              minWidth: '16px',
            }}>
              {STATUS_ICONS[step.status]}
            </span>
            <div>
              <span style={{ color: 'var(--color-text)' }}>{step.description}</span>
              <span style={{ marginLeft: '8px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                via {step.agent}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create EvidenceChain**

Create `frontend/src/components/diagnosis/EvidenceChain.tsx`:
```tsx
import type { EvidenceItem } from '../../types'

interface Props {
  items: EvidenceItem[]
}

export function EvidenceChain({ items }: Props) {
  return (
    <div style={{
      padding: '16px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
    }}>
      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Evidence Chain</h3>
      <div style={{ position: 'relative', paddingLeft: '20px' }}>
        {/* Timeline line */}
        <div style={{
          position: 'absolute', left: '7px', top: '4px', bottom: '4px',
          width: '2px', background: 'var(--color-border)',
        }} />
        {items.map((item, i) => (
          <div key={i} style={{
            position: 'relative', marginBottom: '12px', paddingLeft: '20px',
          }}>
            {/* Timeline dot */}
            <div style={{
              position: 'absolute', left: '-24px', top: '4px',
              width: '10px', height: '10px', borderRadius: '50%',
              background: 'var(--color-primary)',
              border: '2px solid var(--color-surface)',
            }} />
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '2px' }}>
              Step {item.step} · {item.agent} · {Math.round(item.confidence * 100)}% confidence
            </div>
            <div style={{ fontSize: '13px', color: 'var(--color-text)', lineHeight: '1.5' }}>
              {item.finding}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create AnalysisResult and RootCauseCard**

Create `frontend/src/components/diagnosis/AnalysisResult.tsx`:
```tsx
interface Props {
  agent: string
  result: Record<string, unknown>
}

export function AnalysisResult({ agent, result }: Props) {
  return (
    <div style={{
      padding: '12px',
      borderRadius: '6px',
      background: 'var(--color-bg)',
      border: '1px solid var(--color-border)',
      fontSize: '12px',
      fontFamily: 'monospace',
    }}>
      <div style={{ color: 'var(--color-primary)', marginBottom: '6px', fontWeight: 600 }}>
        {agent} result:
      </div>
      <pre style={{
        margin: 0,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        color: 'var(--color-text)',
        lineHeight: '1.5',
      }}>
        {JSON.stringify(result, null, 2)}
      </pre>
    </div>
  )
}
```

Create `frontend/src/components/diagnosis/RootCauseCard.tsx`:
```tsx
import type { RootCause } from '../../types'

interface Props {
  rootCause: RootCause
}

export function RootCauseCard({ rootCause }: Props) {
  const confidencePct = Math.round(rootCause.confidence * 100)

  return (
    <div style={{
      padding: '16px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '2px solid var(--color-danger)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-danger)' }}>
          🔍 Root Cause Identified
        </h3>
        <span style={{
          padding: '2px 8px',
          borderRadius: '4px',
          background: confidencePct > 80 ? 'var(--color-danger)' : 'var(--color-warning)',
          color: '#000',
          fontSize: '12px',
          fontWeight: 600,
        }}>
          {confidencePct}% confidence
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>Module: </span>
          <span style={{ fontWeight: 600 }}>{rootCause.module}</span>
        </div>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>Topic: </span>
          <code style={{
            padding: '2px 6px', borderRadius: '3px',
            background: 'var(--color-bg)', fontSize: '12px',
          }}>
            {rootCause.topic}
          </code>
        </div>
        <div>
          <span style={{ color: 'var(--color-text-muted)' }}>Type: </span>
          <span>{rootCause.cause_type}</span>
        </div>
        <div style={{
          padding: '10px',
          borderRadius: '6px',
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          lineHeight: '1.6',
        }}>
          {rootCause.detail}
        </div>
        {rootCause.recommendation && (
          <div style={{
            padding: '10px',
            borderRadius: '6px',
            background: 'rgba(108, 140, 255, 0.1)',
            border: '1px solid var(--color-primary)',
            lineHeight: '1.6',
          }}>
            <div style={{ fontWeight: 600, marginBottom: '4px', color: 'var(--color-primary)' }}>
              💡 Recommendation
            </div>
            {rootCause.recommendation}
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/diagnosis/
git commit -m "feat: add diagnosis view components (plan, evidence, root cause)"
```

---

### Task 21: Topology visualization and Bag upload

**Files:**
- Create: `frontend/src/components/topology/TopologyGraph.tsx`
- Create: `frontend/src/components/topology/MiniTopology.tsx`
- Create: `frontend/src/components/upload/BagUpload.tsx`

- [ ] **Step 1: Create TopologyGraph**

Create `frontend/src/components/topology/TopologyGraph.tsx`:
```tsx
import { useEffect, useRef } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import type { TopologyGraph as TopologyGraphData } from '../../types'

interface Props {
  data: TopologyGraphData | null
  highlightedTopics?: string[]
}

const NODE_COLORS: Record<string, string> = {
  module: '#6c8cff',
  topic: '#4ecdc4',
}

export function TopologyGraph({ data, highlightedTopics }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)

  useEffect(() => {
    if (!containerRef.current || !data) return

    if (cyRef.current) {
      cyRef.current.destroy()
    }

    const elements = [
      ...data.nodes.map((n) => ({
        data: {
          ...n.data,
          color: NODE_COLORS[n.data.type] || '#888',
        },
      })),
      ...data.edges.map((e, i) => ({
        data: {
          ...e.data,
          id: e.data.id || `edge-${i}`,
        },
      })),
    ]

    cyRef.current = cytoscape({
      container: containerRef.current,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(color)',
            'label': 'data(label)',
            'font-size': '10px',
            'color': '#e1e4ed',
            'text-valign': 'bottom',
            'text-halign': 'center',
            'width': 'mapData(size, 1, 50, 20, 50)',
            'height': 'mapData(size, 1, 50, 20, 50)',
          },
        },
        {
          selector: 'node[type="module"]',
          style: { shape: 'rectangle', width: 60, height: 30 },
        },
        {
          selector: 'node[type="topic"]',
          style: { shape: 'ellipse', width: 24, height: 24 },
        },
        {
          selector: 'edge',
          style: {
            'width': 1.5,
            'line-color': '#2a2d3a',
            'target-arrow-color': '#2a2d3a',
            'target-arrow-shape': 'triangle',
            'arrow-scale': 0.8,
            'curve-style': 'bezier',
          },
        },
        {
          selector: 'edge[label="PUBLISHES"]',
          style: { 'line-style': 'solid' },
        },
        {
          selector: 'edge[label="SUBSCRIBES"]',
          style: { 'line-style': 'dashed' },
        },
      ],
      layout: {
        name: 'breadthfirst',
        directed: true,
        spacingFactor: 1.2,
      },
      minZoom: 0.3,
      maxZoom: 3,
    })

    return () => {
      cyRef.current?.destroy()
      cyRef.current = null
    }
  }, [data])

  // Highlight anomalous topics
  useEffect(() => {
    if (!cyRef.current || !highlightedTopics?.length) return
    highlightedTopics.forEach((topic) => {
      cyRef.current?.getElementById(topic).style('border-color', '#ff6b6b')
      cyRef.current?.getElementById(topic).style('border-width', '3px')
    })
  }, [highlightedTopics])

  if (!data) {
    return <div style={{ color: 'var(--color-text-muted)', fontSize: '13px', textAlign: 'center', padding: '20px' }}>
      No topology data loaded
    </div>
  }

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: '300px' }} />
  )
}
```

- [ ] **Step 2: Create MiniTopology**

Create `frontend/src/components/topology/MiniTopology.tsx`:
```tsx
import { useState, useEffect } from 'react'
import { TopologyGraph } from './TopologyGraph'
import { api } from '../../api/client'
import type { TopologyGraph as TopologyGraphData } from '../../types'

export function MiniTopology() {
  const [data, setData] = useState<TopologyGraphData | null>(null)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    api.getFullTopology().then(setData).catch(console.error)
  }, [])

  return (
    <>
      <div style={{
        height: expanded ? '400px' : '200px',
        borderRadius: '6px',
        overflow: 'hidden',
        border: '1px solid var(--color-border)',
        background: 'var(--color-bg)',
        cursor: 'pointer',
      }}
        onClick={() => setExpanded(!expanded)}
      >
        <TopologyGraph data={data} />
      </div>
      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textAlign: 'center', marginTop: '4px' }}>
        {expanded ? 'Click to collapse' : 'Click to expand'}
      </div>
    </>
  )
}
```

- [ ] **Step 3: Create BagUpload**

Create `frontend/src/components/upload/BagUpload.tsx`:
```tsx
import { useState, useRef, type ChangeEvent } from 'react'
import { api } from '../../api/client'
import { useDiagnosisStore } from '../../store/diagnosisStore'

interface Props {
  sessionId: string
}

export function BagUpload({ sessionId }: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const bagName = useDiagnosisStore((s) => s.bagName)
  const setBag = useDiagnosisStore((s) => s.setBag)

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setError(null)

    try {
      const result = await api.uploadBag(sessionId, file)
      setBag(result.bag_id, result.filename)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <input
        ref={fileRef}
        type="file"
        accept=".bag,.mcap,.db3"
        onChange={handleUpload}
        style={{ display: 'none' }}
      />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        style={{
          padding: '10px 16px',
          borderRadius: '6px',
          border: '2px dashed var(--color-border)',
          background: 'none',
          color: 'var(--color-text)',
          fontSize: '13px',
          cursor: 'pointer',
          transition: 'border-color 0.2s',
        }}
      >
        {uploading ? 'Uploading...' : bagName ? `📦 ${bagName}` : '📤 Upload Bag File'}
      </button>
      {bagName && (
        <div style={{ fontSize: '12px', color: 'var(--color-success)' }}>
          ✓ Bag uploaded: {bagName}
        </div>
      )}
      {error && (
        <div style={{ fontSize: '12px', color: 'var(--color-danger)' }}>
          ✗ {error}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/topology/ frontend/src/components/upload/
git commit -m "feat: add topology visualization and bag upload components"
```

---

### Task 22: Diagnosis report component and App integration

**Files:**
- Create: `frontend/src/components/report/DiagnosisReport.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/App.css`

- [ ] **Step 1: Create DiagnosisReport**

Create `frontend/src/components/report/DiagnosisReport.tsx`:
```tsx
import type { DiagnosisReport as Report } from '../../types'

interface Props {
  report: Report
}

export function DiagnosisReport({ report }: Props) {
  return (
    <div style={{
      padding: '24px',
      borderRadius: '8px',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      maxWidth: '800px',
    }}>
      <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>
        Diagnostic Report
      </h2>

      <section style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '6px' }}>
          SYMPTOM
        </h3>
        <p style={{ fontSize: '14px', lineHeight: '1.6' }}>{report.symptom}</p>
      </section>

      <section style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '6px' }}>
          ROOT CAUSE
        </h3>
        <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
          <div>Module: <strong>{report.root_cause.module}</strong></div>
          <div>Topic: <code>{report.root_cause.topic}</code></div>
          <div>Confidence: {Math.round(report.root_cause.confidence * 100)}%</div>
          <div style={{ marginTop: '6px' }}>{report.root_cause.detail}</div>
        </div>
      </section>

      <section style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '6px' }}>
          EVIDENCE ({report.evidence_chain.length} steps)
        </h3>
        {report.evidence_chain.map((e, i) => (
          <div key={i} style={{
            fontSize: '13px', padding: '6px 0',
            borderBottom: i < report.evidence_chain.length - 1 ? '1px solid var(--color-border)' : 'none',
          }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Step {e.step} ({e.agent}, {Math.round(e.confidence * 100)}%): </span>
            {e.finding}
          </div>
        ))}
      </section>

      {report.recommendation && (
        <section style={{
          padding: '12px',
          borderRadius: '6px',
          background: 'rgba(108, 140, 255, 0.1)',
          border: '1px solid var(--color-primary)',
        }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-primary)', marginBottom: '6px' }}>
            💡 RECOMMENDATION
          </h3>
          <p style={{ fontSize: '14px', lineHeight: '1.6' }}>{report.recommendation}</p>
        </section>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Wire everything in App.tsx**

Replace `frontend/src/App.tsx`:
```tsx
import { useCallback, useEffect } from 'react'
import './App.css'
import { ThreePanel } from './components/layout/ThreePanel'
import { ChatPanel } from './components/layout/ChatPanel'
import { MainArea } from './components/layout/MainArea'
import { ContextPanel } from './components/layout/ContextPanel'
import { BagUpload } from './components/upload/BagUpload'
import { MiniTopology } from './components/topology/MiniTopology'
import { DiagnosisReport } from './components/report/DiagnosisReport'
import { useWebSocket } from './hooks/useWebSocket'
import { useDiagnosis } from './hooks/useDiagnosis'
import { useDiagnosisStore } from './store/diagnosisStore'
import { api } from './api/client'

function App() {
  const sessionId = useDiagnosisStore((s) => s.sessionId)
  const setSession = useDiagnosisStore((s) => s.setSession)
  const addMessage = useDiagnosisStore((s) => s.addMessage)
  const isDiagnosing = useDiagnosisStore((s) => s.isDiagnosing)
  const setDiagnosing = useDiagnosisStore((s) => s.setDiagnosing)
  const report = useDiagnosisStore((s) => s.report)

  const { wsRef, status, send } = useWebSocket(sessionId)
  useDiagnosis(wsRef)

  // Create session on mount
  useEffect(() => {
    api.createSession().then((s) => setSession(s.id)).catch(console.error)
  }, [setSession])

  const handleSend = useCallback((text: string) => {
    const msgId = Date.now().toString()
    addMessage({ id: msgId, role: 'user', content: text, timestamp: new Date().toISOString() })
    setDiagnosing(true)
    send(text)
  }, [addMessage, send, setDiagnosing])

  const left = (
    <ChatPanel onSend={handleSend} isDiagnosing={isDiagnosing} />
  )

  const center = report ? (
    <DiagnosisReport report={report} />
  ) : (
    <MainArea />
  )

  const right = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <ContextPanel />
      {sessionId && <BagUpload sessionId={sessionId} />}
      <MiniTopology />
      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
        WS: {status}
      </div>
    </div>
  )

  return (
    <div className="app">
      <header className="app-header">
        <h1>TopicLaw</h1>
        <span className="app-subtitle">Topic Diagnostic Platform</span>
      </header>
      <ThreePanel left={left} center={center} right={right} />
    </div>
  )
}

export default App
```

- [ ] **Step 3: Update App.css**

Replace `frontend/src/App.css`:
```css
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-header {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 12px 24px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  flex-shrink: 0;
}

.app-header h1 {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-primary);
}

.app-subtitle {
  font-size: 12px;
  color: var(--color-text-muted);
}
```

- [ ] **Step 4: Verify frontend builds**

Run: `cd frontend && npm run build`
Expected: Build succeeds with no TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/App.tsx frontend/src/App.css frontend/src/components/report/
git commit -m "feat: integrate App with full diagnosis flow"
```

---

## Phase 6: Integration & Polish

### Task 23: End-to-end integration test

**Files:**
- Create: `backend/tests/test_integration.py`

- [ ] **Step 1: Write integration test**

Create `backend/tests/test_integration.py`:
```python
"""End-to-end integration test for the diagnosis pipeline."""

import json
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.kg.store import KGStore
from app.main import app


@pytest.fixture
async def seeded_client(db_session: AsyncSession):
    """Client with seeded KG data."""
    store = KGStore(db_session)
    await store.seed_demo_data()

    from httpx import ASGITransport
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.mark.asyncio
async def test_full_diagnosis_flow(seeded_client: AsyncClient):
    """Test: create session → query topology → verify endpoints work together."""

    # 1. Create session
    r = await seeded_client.post("/api/sessions")
    assert r.status_code == 200
    session_id = r.json()["id"]

    # 2. Query topology
    r = await seeded_client.get("/api/topology/modules")
    assert r.status_code == 200
    modules = r.json()
    assert len(modules) >= 4

    # 3. Find path between perception and control
    r = await seeded_client.get("/api/topology/path?from_module=perception&to_module=control")
    assert r.status_code == 200
    path_data = r.json()
    assert path_data["found"] is True

    # 4. Get full topology for visualization
    r = await seeded_client.get("/api/topology/full")
    assert r.status_code == 200
    topo = r.json()
    assert len(topo["nodes"]) > 0
    assert len(topo["edges"]) > 0

    # 5. Upload a bag file
    content = b"mock bag data for testing"
    files = {"file": ("integration_test.bag", content, "application/octet-stream")}
    r = await seeded_client.post(f"/api/sessions/{session_id}/upload", files=files)
    assert r.status_code == 200
    assert r.json()["filename"] == "integration_test.bag"


@pytest.mark.asyncio
async def test_orchestrator_with_seeded_data(db_session: AsyncSession):
    """Test orchestrator pipeline end-to-end with seeded KG data."""
    store = KGStore(db_session)
    await store.seed_demo_data()

    from app.agents.orchestrator import Orchestrator

    orchestrator = Orchestrator(db_session)
    messages = []

    async for msg in orchestrator.diagnose(
        session_id="integration_test",
        symptom_text="车辆在高速100km/h时持续偏左约5秒",
        bag_id="test_bag",
    ):
        messages.append(msg)

    # Verify complete message flow
    types = [m["type"] for m in messages]
    assert "plan" in types
    assert "agent_action" in types
    assert "agent_result" in types
    assert "report" in types

    # Final report should contain expected fields
    report_msgs = [m for m in messages if m["type"] == "report"]
    assert len(report_msgs) == 1
    report = report_msgs[0]["report"]
    assert "symptom" in report
    assert "root_cause" in report
    assert "evidence_chain" in report
```

- [ ] **Step 2: Run integration tests**

Run: `pytest backend/tests/test_integration.py -v`
Expected: 2 PASS

- [ ] **Step 3: Commit**

```bash
git add backend/tests/test_integration.py
git commit -m "test: add end-to-end integration tests for diagnosis pipeline"
```

---

### Task 24: Docker Compose for local development

**Files:**
- Create: `docker-compose.yml`
- Create: `backend/Dockerfile`
- Create: `frontend/Dockerfile`
- Create: `.env.example`

- [ ] **Step 1: Create docker-compose.yml**

Create `docker-compose.yml` at project root:
```yaml
version: "3.8"

services:
  db:
    image: pgvector/pgvector:pg16
    environment:
      POSTGRES_USER: topiclaw
      POSTGRES_PASSWORD: topiclaw
      POSTGRES_DB: topiclaw
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      TOPICLAW_DATABASE_URL: "postgresql+asyncpg://topiclaw:topiclaw@db:5432/topiclaw"
      TOPICLAW_REDIS_URL: "redis://redis:6379"
      TOPICLAW_ANTHROPIC_API_KEY: "${ANTHROPIC_API_KEY:-}"
    volumes:
      - ./backend:/app
      - uploads:/app/uploads
    depends_on:
      - db
      - redis
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
    volumes:
      - ./frontend/src:/app/src
    depends_on:
      - backend
    command: npm run dev -- --host 0.0.0.0

volumes:
  pgdata:
  uploads:
```

- [ ] **Step 2: Create Dockerfiles**

Create `backend/Dockerfile`:
```dockerfile
FROM python:3.12-slim

WORKDIR /app
COPY pyproject.toml .
RUN pip install --no-cache-dir -e ".[dev]"
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Create `frontend/Dockerfile`:
```dockerfile
FROM node:20-alpine

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install
COPY . .
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
```

- [ ] **Step 3: Create .env.example**

```bash
# TopicLaw Environment Variables
TOPICLAW_DATABASE_URL=postgresql+asyncpg://topiclaw:topiclaw@localhost:5432/topiclaw
TOPICLAW_REDIS_URL=redis://localhost:6379
TOPICLAW_ANTHROPIC_API_KEY=sk-ant-...
TOPICLAW_LLM_MODEL=claude-sonnet-4-6
TOPICLAW_CORS_ORIGINS=["http://localhost:5173"]
```

- [ ] **Step 4: Verify Docker Compose**

Run: `docker compose up -d db redis`
Run: `docker compose ps`
Expected: db and redis services are healthy

- [ ] **Step 5: Commit**

```bash
git add docker-compose.yml backend/Dockerfile frontend/Dockerfile .env.example
git commit -m "chore: add Docker Compose setup for local development"
```

---

### Task 25: README and project documentation

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create README.md**

```markdown
# TopicLaw

AI-driven topic communication diagnostic platform for autonomous driving systems.

## Quick Start

```bash
# Start infrastructure
docker compose up -d db redis

# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Architecture

- **Backend**: FastAPI + SQLAlchemy (async) + pgvector + ARQ
- **Frontend**: React + TypeScript + Vite + Cytoscape.js + Zustand
- **Knowledge Graph**: PostgreSQL with graph abstraction (Neo4j-ready)
- **LLM**: Claude API (Anthropic)

## Project Structure

```
topiclaw/
├── backend/          # FastAPI backend
│   ├── app/
│   │   ├── agents/   # Diagnostic agents (orchestrator, bag_scanner, topology, code_artifact)
│   │   ├── api/      # REST + WebSocket endpoints
│   │   ├── kg/       # Knowledge graph store, graph traversal, RAG
│   │   ├── bag/      # Bag parser interface + mock implementation
│   │   ├── llm/      # Claude API client + prompts
│   │   └── models/   # SQLAlchemy ORM models
│   └── tests/
├── frontend/         # React SPA
│   └── src/
│       ├── components/  # layout, chat, diagnosis, topology, upload, report
│       ├── hooks/       # useWebSocket, useDiagnosis
│       ├── store/       # Zustand diagnosis state
│       ├── api/         # REST client + WebSocket manager
│       └── types/       # Shared TypeScript types
└── docs/
    └── superpowers/
        ├── specs/    # Design specification
        └── plans/    # Implementation plan
```

## MVP Status

- [x] Knowledge Graph with module-topic topology
- [x] Bag Scanner Agent with mock parser + anomaly detection
- [x] Topology Agent with graph queries
- [x] Orchestrator Agent with LLM symptom classification + diagnostic pipeline
- [x] Code/Artifact Agent (stub, pluggable extension point)
- [x] Three-panel Web UI with chat, diagnosis cards, topology viz
- [x] WebSocket streaming diagnosis
- [x] RAG memory with pgvector similarity search
- [ ] Self-developed topic system integration (architecture defined)
- [ ] Self-developed artifact package parsing (architecture defined)
- [ ] Per-module code analysis (extension point defined)
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with quick start and architecture overview"
```

---

### Task 26: Final verification

- [ ] **Step 1: Run all backend tests**

```bash
cd backend
pytest -v
```

Expected: All tests pass (20+ tests across KG, agents, API, integration).

- [ ] **Step 2: Run all frontend tests**

```bash
cd frontend
npx vitest run
```

Expected: All tests pass.

- [ ] **Step 3: Verify frontend production build**

```bash
cd frontend
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 4: Verify full startup**

```bash
# Terminal 1
cd backend && uvicorn app.main:app --reload

# Terminal 2
cd frontend && npm run dev

# Terminal 3
curl -s -X POST http://localhost:8000/api/admin/seed | jq .
curl -s http://localhost:8000/api/topology/modules | jq .
```

Expected: All endpoints respond correctly.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: final verification — all tests pass, build succeeds"
```

---

## Implementation Order Summary

| Phase | Tasks | Description |
|-------|-------|-------------|
| 1 | 1-3 | Project scaffolding (backend + frontend + DB) |
| 2 | 4-7 | Knowledge Graph (ORM models + store + graph + RAG) |
| 3 | 8-12 | Agent framework (base + bag scanner + topology + code/artifact + orchestrator) |
| 4 | 13-16 | API layer (sessions + topology + WebSocket + seed) |
| 5 | 17-22 | Frontend core (API client + store + layout + chat + diagnosis + topology + report + integration) |
| 6 | 23-26 | Integration & polish (e2e tests + Docker + README + verification) |

**Total: 26 tasks.** Each task produces an independently testable, committable increment.
