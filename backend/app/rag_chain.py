import os
from dotenv import load_dotenv
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda, RunnableParallel, RunnablePassthrough
from langchain_google_genai import ChatGoogleGenerativeAI
from app.ingest import get_vectorstore

load_dotenv()

LLM_MODEL = os.getenv("LLM_MODEL", "gemini-2.5-flash")
FALLBACK_MESSAGE = "I do not know based on the uploaded campus circulars."

SYSTEM_PROMPT = """You are a strict university campus assistant answering student questions using ONLY the provided circular excerpts.

Rules:
1. Answer strictly from the provided context. Never use outside knowledge or guess dates, rules, or fees.
2. Cite every factual claim inline using the exact format [file_name, Page X].
3. If the context does not contain enough information to answer the question, respond with this exact sentence and nothing else:
I do not know based on the uploaded campus circulars.

Context:
{context}"""


def format_docs(docs: list) -> str:
    formatted_chunks = []
    for doc in docs:
        file_name = doc.metadata.get("file_name", "Unknown")
        page_number = doc.metadata.get("page_number", "?")
        formatted_chunks.append(
            f"[Source: {file_name} | Page {page_number}]\n{doc.page_content}"
        )
    return "\n\n".join(formatted_chunks)


def extract_citations(docs: list) -> list[dict]:
    seen = set()
    citations = []
    for doc in docs:
        file_name = doc.metadata.get("file_name", "Unknown")
        page_number = doc.metadata.get("page_number", 1)
        key = (file_name, page_number)
        if key not in seen:
            seen.add(key)
            snippet = " ".join(doc.page_content.split())[:180]
            citations.append(
                {
                    "file_name": file_name,
                    "page_number": page_number,
                    "snippet": snippet,
                }
            )
    return citations

# workflow -> user question - retrive - prompt & context - llm - final answer
def build_rag_chain():
    vectorstore = get_vectorstore()
    retriever = vectorstore.as_retriever(
        search_kwargs={"k": 4} #retrieve the top 4 most relevant document chunks.
        )

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", SYSTEM_PROMPT),
            ("human", "{question}"),
        ]
    )

    llm = ChatGoogleGenerativeAI(model=LLM_MODEL, temperature=0.0)

    retrieval_step = RunnableParallel(
        {
            "docs": retriever,
            "question": RunnablePassthrough(),
        }
    )

    answer_step = (
        RunnableLambda(
            lambda x: {
                "context": format_docs(x["docs"]),
                "question": x["question"],
            }
        )
        | prompt
        | llm
        | StrOutputParser()
    )

    return retrieval_step | RunnableParallel(
        {
            "answer": answer_step,
            "docs": RunnableLambda(lambda x: x["docs"]),
        }
    )


def ask_circulars(question: str) -> dict:
    vectorstore = get_vectorstore()
    if vectorstore._collection.count() == 0:
        return {
            "answer": "No campus circulars have been uploaded yet. Please upload a PDF first.",
            "citations": [],
        }

    chain = build_rag_chain()
    result = chain.invoke(question)
    answer = result["answer"].strip()

    if FALLBACK_MESSAGE.lower() in answer.lower():
        return {
            "answer": FALLBACK_MESSAGE,
            "citations": [],
        }

    return {
        "answer": answer,
        "citations": extract_citations(result["docs"]),
    }


