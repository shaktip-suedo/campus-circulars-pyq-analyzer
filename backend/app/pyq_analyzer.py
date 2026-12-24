import os
from pathlib import Path
from typing import Literal
from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from pydantic import BaseModel, Field

load_dotenv()

LLM_MODEL = os.getenv("LLM_MODEL", "gemini-2.5-flash")

ANALYZER_SYSTEM_PROMPT = """You are an expert university exam analyst. You will receive text extracted from 1 to 3 Previous Year Question (PYQ) papers.

Your task:
1. Identify all recurring and distinct exam topics across the uploaded papers.
2. Count the exact frequency (number of questions/sub-questions) for each topic across all papers.
3. Map each topic to its unit or module (use the unit/module labels in the paper if present; otherwise assign a logical module name like 'Module 1 - Core Concepts').
4. Assign a priority level ('High', 'Medium', or 'Low') based on repetition across papers and likely exam weightage.
5. Include 1 to 3 representative sample questions and list the exact source file names where each topic appeared.
6. Sort the topics from highest frequency to lowest frequency."""


class TopicAnalysisItem(BaseModel):
    topic: str = Field(description="Concise name of the exam topic")
    unit_module: str = Field(
        description="Unit or module name, e.g., Unit 1 or Module 2"
    )
    frequency: int = Field(
        ge=1, description="Total number of times this topic appeared across the papers"
    )
    priority: Literal["High", "Medium", "Low"] = Field(
        description="Study priority based on repetition and weightage"
    )
    sample_questions: list[str] = Field(
        description="1 to 3 representative questions from the uploaded papers"
    )
    source_files: list[str] = Field(
        description="Exact PDF file names where this topic appeared"
    )


class PYQAnalysisReport(BaseModel):
    subject_summary: str = Field(
        description="Short 1-2 sentence overview of the subject and exam pattern"
    )
    total_papers_analyzed: int = Field(
        ge=1, description="Number of PYQ PDFs analyzed"
    )
    high_priority_topics: list[str] = Field(
        description="Top 3 to 5 highest-priority exam topics to study first"
    )
    topics: list[TopicAnalysisItem] = Field(
        description="List of analyzed topics sorted by frequency descending"
    )


def extract_pyq_text(file_paths: list[str]) -> str:
    if not 1 <= len(file_paths) <= 3:
        raise ValueError("Please provide between 1 and 3 PYQ PDF files.")

    sections = []
    for raw_path in file_paths:
        path = Path(raw_path)
        if not path.exists():
            raise FileNotFoundError(f"PYQ PDF not found: {raw_path}")

        loader = PyPDFLoader(str(path))
        pages = loader.load()
        page_texts = [
            f"[Page {int(p.metadata.get('page', 0)) + 1}]\n{p.page_content.strip()}"
            for p in pages
            if p.page_content and p.page_content.strip()
        ]

        if not page_texts:
            raise ValueError(f"No extractable text found in {path.name}.")

        sections.append(f"=== FILE: {path.name} ===\n" + "\n\n".join(page_texts))

    return "\n\n".join(sections)


def analyze_pyqs(file_paths: list[str]) -> dict:
    combined_text = extract_pyq_text(file_paths)

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", ANALYZER_SYSTEM_PROMPT),
            (
                "human",
                "Analyze the following {paper_count} PYQ paper(s) and return the structured report:\n\n{papers_text}",
            ),
        ]
    )

    llm = ChatGoogleGenerativeAI(model=LLM_MODEL, temperature=0.0)
    structured_llm = llm.with_structured_output(PYQAnalysisReport)

    chain = prompt | structured_llm
    report: PYQAnalysisReport = chain.invoke(
        {
            "paper_count": len(file_paths),
            "papers_text": combined_text,
        }
    )

    report.topics.sort(key=lambda item: item.frequency, reverse=True)
    return report.model_dump()