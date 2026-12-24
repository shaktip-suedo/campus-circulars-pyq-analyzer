import os
import shutil
import tempfile
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from app.ingest import get_vectorstore, ingest_pdf
from app.pyq_analyzer import analyze_pyqs
from app.rag_chain import ask_circulars

load_dotenv()

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./data/uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app = FastAPI(
    title="Campus Circulars & PYQ Exam Analyzer API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=1000)


class Citation(BaseModel):
    file_name: str
    page_number: int
    snippet: str


class AskResponse(BaseModel):
    answer: str
    citations: list[Citation]


def validate_pdf(file: UploadFile) -> str:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file '{file.filename}'. Only PDF files are supported.",
        )
    return Path(file.filename).name


@app.get("/health")
def health_check():
    vectorstore = get_vectorstore()
    return {
        "status": "ok",
        "indexed_chunks": vectorstore._collection.count(),
    }


@app.post("/upload")
def upload_circular(file: UploadFile = File(...)):
    safe_name = validate_pdf(file)
    destination = UPLOAD_DIR / safe_name

    try:
        with destination.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        result = ingest_pdf(str(destination))
        return {
            "message": "Circular uploaded and indexed successfully.",
            **result,
        }
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(exc)}")
    finally:
        file.file.close()


@app.post("/ask", response_model=AskResponse)
def ask_question(payload: AskRequest):
    try:
        return ask_circulars(payload.question.strip())
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"RAG query failed: {str(exc)}")


@app.post("/analyze-pyq")
def analyze_pyq_papers(files: list[UploadFile] = File(...)):
    if not 1 <= len(files) <= 3:
        raise HTTPException(
            status_code=400,
            detail="Please upload between 1 and 3 PYQ PDF files.",
        )

    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            saved_paths = []
            for file in files:
                safe_name = validate_pdf(file)
                target_path = Path(temp_dir) / safe_name
                with target_path.open("wb") as buffer:
                    shutil.copyfileobj(file.file, buffer)
                file.file.close()
                saved_paths.append(str(target_path))

            return analyze_pyqs(saved_paths)
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"PYQ analysis failed: {str(exc)}")
    