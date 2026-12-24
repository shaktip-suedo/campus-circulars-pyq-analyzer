import { useState } from "react";
import {
  Upload,
  Send,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
} from "lucide-react";
import { uploadCircular, askCirculars } from "../api";

export default function CircularsTab({ onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [uploadError, setUploadError] = useState("");

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState([]);
  const [activeSnippet, setActiveSnippet] = useState(null);

  async function processUpload(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Please upload a valid PDF file.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadStatus(null);

    try {
      const result = await uploadCircular(file);
      setUploadStatus(result);
      if (onUploadSuccess) {
        onUploadSuccess();
      }
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processUpload(file);
  }

  async function handleAsk(e) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || asking) return;

    const userMsg = { role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setAsking(true);
    setActiveSnippet(null);

    try {
      const data = await askCirculars(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer,
          citations: data.citations || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Error: ${err.message}`,
          citations: [],
          isError: true,
        },
      ]);
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm h-fit">
        <h2 className="text-base font-semibold text-slate-900 mb-1">
          Upload Campus Circular
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Index exam schedules, notices, or syllabus PDFs into ChromaDB.
        </p>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition ${
            isDragging
              ? "border-indigo-500 bg-indigo-50"
              : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50"
          }`}
        >
          <input
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => processUpload(e.target.files?.[0])}
            disabled={uploading}
          />
          {uploading ? (
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
          ) : (
            <Upload className="w-8 h-8 text-slate-400 mb-2" />
          )}
          <span className="text-sm font-medium text-slate-700 text-center">
            {uploading ? "Indexing PDF..." : "Drag & drop PDF or click to browse"}
          </span>
          <span className="text-xs text-slate-400 mt-1">PDF files only</span>
        </label>

        {uploadStatus && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{uploadStatus.file_name}</p>
              <p>
                {uploadStatus.pages_loaded} page(s) loaded •{" "}
                {uploadStatus.chunks_stored} chunks indexed
              </p>
            </div>
          </div>
        )}

        {uploadError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}
      </div>

      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[560px]">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Ask Campus Circulars
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-6">
              <FileText className="w-10 h-10 mb-2 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">
                Ask any question about your uploaded circulars
              </p>
              <p className="text-xs mt-1">
                Every answer is grounded in your PDFs with exact file and page
                citations.
              </p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white"
                    : msg.isError
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200/80">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                      Sources
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.citations.map((cit, cIdx) => (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() =>
                            setActiveSnippet(
                              activeSnippet?.file_name === cit.file_name &&
                                activeSnippet?.page_number === cit.page_number
                                ? null
                                : cit
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 transition"
                        >
                          <FileText className="w-3 h-3" />
                          {cit.file_name} • Page {cit.page_number}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {asking && (
            <div className="flex justify-start">
              <div className="bg-slate-100 rounded-2xl px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                Searching circulars...
              </div>
            </div>
          )}
        </div>

        {activeSnippet && (
          <div className="mx-5 mb-3 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-slate-700">
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-indigo-900">
                Excerpt — {activeSnippet.file_name} (Page{" "}
                {activeSnippet.page_number})
              </span>
              <button
                type="button"
                onClick={() => setActiveSnippet(null)}
                className="text-indigo-600 hover:underline font-medium"
              >
                Close
              </button>
            </div>
            <p className="italic text-slate-600">"{activeSnippet.snippet}..."</p>
          </div>
        )}

        <form
          onSubmit={handleAsk}
          className="p-4 border-t border-slate-100 flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., When is the end-semester exam fee deadline?"
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            disabled={asking}
          />
          <button
            type="submit"
            disabled={asking || question.trim().length < 3}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}