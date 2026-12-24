import { useEffect, useState } from "react";
import { GraduationCap, MessageSquareText, BarChart3 } from "lucide-react";
import { checkHealth } from "./api";
import CircularsTab from "./components/CircularsTab";
import PyqAnalyzerTab from "./components/PyqAnalyzerTab";

export default function App() {
  const [activeTab, setActiveTab] = useState("circulars");
  const [health, setHealth] = useState({ status: "checking", indexed_chunks: 0 });

  async function refreshHealth() {
    setHealth((prev) => ({ ...prev, status: "checking" }));
    try {
      const data = await checkHealth();
      setHealth(data);
    } catch {
      setHealth({ status: "offline", indexed_chunks: 0 });
    }
  }

  useEffect(() => {
    refreshHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Campus Circulars & PYQ Exam Analyzer
              </h1>
              <p className="text-xs text-slate-500">
                Grounded RAG Q&A • Structured PYQ Topic Intelligence
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshHealth}
            className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 transition w-fit cursor-pointer"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                health.status === "ok"
                  ? "bg-emerald-500"
                  : health.status === "checking"
                  ? "bg-amber-400 animate-pulse"
                  : "bg-rose-500"
              }`}
            />
            {health.status === "ok" && <span>System Ready</span>}
            {health.status === "checking" && <span>Waking up server...</span>}
            {health.status === "offline" && (
              <span className="text-rose-600">Server Offline • Retry</span>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("circulars")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "circulars"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MessageSquareText className="w-4 h-4" />
            Ask Circulars
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("pyq")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "pyq"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            PYQ Analyzer
          </button>
        </div>

        {activeTab === "circulars" ? (
          <CircularsTab onUploadSuccess={refreshHealth} />
        ) : (
          <PyqAnalyzerTab />
        )}
      </main>
    </div>
  );
}