import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFLoader
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

load_dotenv()

CHROMA_DB_DIR = os.getenv("CHROMA_DB_DIR", "./chroma_db")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "models/gemini-embedding-001")
COLLECTION_NAME = "campus_circulars"


def get_embeddings() -> GoogleGenerativeAIEmbeddings:
    return GoogleGenerativeAIEmbeddings(model=EMBEDDING_MODEL)


def get_vectorstore() -> Chroma:
    return Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=get_embeddings(),
        persist_directory=CHROMA_DB_DIR,
    )


def ingest_pdf(file_path: str) -> dict:
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"PDF file not found: {file_path}")

    loader = PyPDFLoader(str(path))
    raw_docs = loader.load()

    file_name = path.name
    cleaned_docs = []
    for doc in raw_docs:
        if not doc.page_content or not doc.page_content.strip():
            continue
        zero_indexed_page = doc.metadata.get("page", 0)
        doc.metadata = {
            "source": str(path),
            "file_name": file_name,
            "page_number": int(zero_indexed_page) + 1,
        }
        cleaned_docs.append(doc)

    if not cleaned_docs:
        raise ValueError(
            "No extractable text found in PDF. Ensure it is not a scanned image-only PDF."
        )

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks = text_splitter.split_documents(cleaned_docs)

    chunk_ids = [
        f"{file_name}_p{chunk.metadata['page_number']}_c{idx}"
        for idx, chunk in enumerate(chunks)
    ]

    vectorstore = get_vectorstore()
    vectorstore.add_documents(documents=chunks, ids=chunk_ids)

    return {
        "file_name": file_name,
        "pages_loaded": len(cleaned_docs),
        "chunks_stored": len(chunks),
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python -m app.ingest <path_to_pdf>")
        sys.exit(1)
    result = ingest_pdf(sys.argv[1])
    print("Ingestion complete:", result)