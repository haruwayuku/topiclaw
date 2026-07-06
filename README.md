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
├── backend/              # FastAPI backend
│   ├── app/
│   │   ├── agents/       # Diagnostic agents (orchestrator, bag_scanner, topology, code_artifact)
│   │   ├── api/          # REST + WebSocket endpoints
│   │   ├── kg/           # Knowledge graph store, graph traversal, RAG
│   │   ├── bag/          # Bag parser interface + mock implementation
│   │   ├── llm/          # Claude API client + prompts
│   │   └── models/       # SQLAlchemy ORM models
│   ├── tests/
│   └── alembic/          # Database migrations
├── frontend/             # React SPA
│   └── src/
│       ├── components/   # layout, chat, diagnosis, topology, upload, report
│       ├── hooks/        # useWebSocket, useDiagnosis
│       ├── store/        # Zustand diagnosis state
│       ├── api/          # REST client + WebSocket manager
│       └── types/        # Shared TypeScript types
├── docs/
│   └── superpowers/
│       ├── specs/        # Design specification
│       └── plans/        # Implementation plan
└── docker-compose.yml    # Infrastructure (db, redis, backend, frontend)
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
