<div align="center">

<h1>Campus Circulars &amp; PYQ Exam Analyzer</h1>

<p><strong>Ask university circulars with exact page-level citations and turn Previous Year Question (PYQ) papers into a high-priority study roadmap.</strong></p>

<p>
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/LangChain-LCEL-1C3C3C?style=for-the-badge" alt="LangChain" />
  <img src="https://img.shields.io/badge/Google%20Gemini-API-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Gemini" />
  <img src="https://img.shields.io/badge/ChromaDB-Vector%20Store-FF6F00?style=for-the-badge" alt="ChromaDB" />
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
</p>

<p>
  <a href="#">Live App (Vercel)</a> •
  <a href="#">API Swagger Docs (Render)</a> •
  <a href="#system-architecture">Architecture</a> •
  <a href="#quick-start-local-setup">Quick Start</a>
</p>

</div>

## Why This Project?

College students waste hours scrolling through scattered PDF notices to find one exam deadline—and spend days manually comparing previous year question papers to figure out what repeats.

**Campus Circulars & PYQ Exam Analyzer** solves both problems using two distinct, purpose-built GenAI architectures:

1. **Ask Circulars (Grounded RAG + Exact Citations):** Upload any exam schedule, notice, or syllabus PDF and ask questions in plain English. Every factual claim is cited inline as `[file_name.pdf, Page X]` with clickable excerpt verification badges. If an answer isn't in the uploaded PDFs, the assistant explicitly refuses instead of hallucinating.
2. **PYQ Exam Analyzer (Long-Context Structured Output):** Upload 1–3 Previous Year Question (PYQ) PDFs. Instead of naive chunking, the full multi-paper context is analyzed using Pydantic-enforced Gemini Structured Outputs to generate a sorted **Topic Frequency Table**, **Unit/Module mapping**, **High/Medium/Low priority badges**, and representative sample questions.

## Key Engineering Highlights

- **Zero-Hallucination Grounding:** `temperature=0.0`, strict closed-book system prompting, and automatic citation stripping when the fallback refusal triggers.
- **1-Indexed Page Citation Pipeline:** Normalizes `PyPDFLoader`'s 0-indexed metadata during ingestion so every chunk carries exact `file_name` and human-readable `page_number`.
- **Idempotent Vector Indexing:** Deterministic chunk IDs (`{file_name}_p{page}_c{idx}`) prevent duplicate embeddings if the same circular is uploaded twice.
- **Schema-Enforced JSON Extraction:** Uses LangChain's `with_structured_output(PYQAnalysisReport)` with Pydantic v2 constraints (`Literal["High", "Medium", "Low"]`, `ge=1`) and deterministic Python sorting.
- **Production-Ready FastAPI Backend:** Threadpool-safe sync routes for blocking LLM/PDF I/O, path-traversal filename sanitization, temporary directory cleanup for PYQs, and configurable CORS.

## System Architecture

```mermaid
flowchart LR
    U["Student (React + Tailwind UI)"]

    subgraph RAG["Pipeline 1: Campus Circulars Q&A (RAG)"]
        UP["POST /upload"] --> P1["PyPDFLoader + 1-Indexed Metadata"]
        P1 --> SP["RecursiveCharacterTextSplitter (1000/200)"]
        SP --> EMB["Gemini Embeddings (gemini-embedding-001)"]
        EMB --> DB[("ChromaDB Persistent Store")]
        ASK["POST /ask"] --> RET["Top-K Retriever (k=4)"]
        DB --> RET
        RET --> LCEL["LCEL RunnableParallel + Gemini (temp=0)"]
        LCEL --> CIT["Grounded Answer + Citation Badges"]
    end

    subgraph PYQ["Pipeline 2: PYQ Exam Analyzer (Structured Output)"]
        PYQUP["POST /analyze-pyq (1-3 PDFs)"] --> EXT["Full-Text Multi-Paper Extractor"]
        EXT --> SO["Gemini + Pydantic (PYQAnalysisReport)"]
        SO --> TBL["Frequency-Sorted Topic Table & Priority Badges"]
    end

    U --> UP
    U --> ASK
    U --> PYQUP
```

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **LLM & Embeddings** | Google Gemini API (`gemini-3.5-flash-lite`, `models/gemini-embedding-001`) |
| **GenAI Orchestration** | LangChain (`langchain-core`, `langchain-chroma`, `langchain-google-genai`, `pypdf`), LCEL, Pydantic v2 |
| **Vector Database** | ChromaDB (local persistent storage) |
| **Backend API** | Python 3.11+, FastAPI, Uvicorn |
| **Frontend UI** | React 19, Vite, Tailwind CSS v4, Lucide Icons |
| **Deployment** | Docker, Render (Backend), Vercel (Frontend) |

## Quick Start (Local Setup)

<details>
<summary><b>Click to expand step-by-step setup (Windows PowerShell)</b></summary>

### 1. Clone the Repository

```powershell
git clone [https://github.com/shaktip-suedo/campus-circulars-pyq-analyzer.git](https://github.com/shaktip-suedo/campus-circulars-pyq-analyzer.git)
cd campus-circulars-pyq-analyzer
```

### 2. Start the FastAPI Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `backend/.env`:

```env
GOOGLE_API_KEY=your_gemini_api_key_here
CHROMA_DB_DIR=./chroma_db
UPLOAD_DIR=./data/uploads
LLM_MODEL=gemini-3.5-flash-lite
EMBEDDING_MODEL=models/gemini-embedding-001
ALLOWED_ORIGINS=http://localhost:5173,[http://127.0.0.1:5173](http://127.0.0.1:5173)
```

Run the backend server:

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Swagger UI will be live at `http://127.0.0.1:8000/docs`.

### 3. Start the React Frontend (New Terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

</details>

<details>
<summary><b>Click to expand API Endpoints Reference</b></summary>

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Returns API status and total ChromaDB indexed chunk count |
| `POST` | `/upload` | Accepts a circular PDF (`multipart/form-data`), chunks, embeds, and indexes it |
| `POST` | `/ask` | Accepts `{"question": "..."}` and returns grounded `answer` + deduplicated `citations` |
| `POST` | `/analyze-pyq` | Accepts 1–3 PYQ PDFs and returns a Pydantic-validated topic frequency JSON report |

</details>

<details>
<summary><b>Click to expand Docker & Cloud Deployment Guide</b></summary>

### Run Backend with Docker

```powershell
cd backend
docker build -t campus-circulars-api .
docker run -p 8000:8000 --env-file .env campus-circulars-api
```

### Free-Tier Cloud Stack
- **Backend (Render):** Deploy `backend/` using the included `Dockerfile`, set `GOOGLE_API_KEY`, `LLM_MODEL`, `EMBEDDING_MODEL`, and `ALLOWED_ORIGINS`.
- **Frontend (Vercel):** Deploy `frontend/` with Vite preset and set `VITE_API_BASE_URL` to your Render backend URL.

</details>

## Author

Built by **Shakti Verma** — B.Tech (Artificial Intelligence).  
[GitHub](https://github.com/shaktip-suedo) • [LinkedIn](https://www.linkedin.com/in/shakti-verma-548471311)