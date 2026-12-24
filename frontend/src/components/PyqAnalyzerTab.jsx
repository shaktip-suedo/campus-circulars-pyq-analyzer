import { useState } from "react";
import {
  Upload,
  Sparkles,
  FileText,
  Trash2,
  AlertCircle,
  Loader2,
  Flame,
} from "lucide-react";
import { analyzePyqs } from "../api";

const PRIORITY_STYLES = {
  High: "bg-rose-100 text-rose-700 border-rose-200",
  Medium: "bg-amber-100 text-amber-700 border-amber-200",
  Low: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

export default function PyqAnalyzerTab() {
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  function addFiles(fileList) {
    setError("");
    const incoming = Array.from(fileList || []).filter((f) =>
      f.name.toLowerCase().endsWith(".pdf")
    );
    if (incoming.length === 0) {
      setError("Only PDF files are accepted.");
      return;
    }

    setFiles((prev) => {
      const merged = [...prev];
      for (const file of incoming) {
        if (!merged.some((f) => f.name === file.name)) {
          merged.push(file);
        }
      }
      if (merged.length > 3) {
        setError("You can analyze up to 3 PYQ PDFs at a time.");
        return merged.slice(0, 3);
      }
      return merged;
    });
  }

  function removeFile(name) {
    setFiles((prev) => prev.filter((f) => f.name !== name));
  }

  async function handleAnalyze() {
    if (files.length === 0 || analyzing) return;
    setAnalyzing(true);
    setError("");

    try {
      const data = await analyzePyqs(files);
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  }

  const maxFrequency = report?.topics?.length
    ? Math.max(...report.topics.map((t) => t.frequency), 1)
    : 1;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Upload Previous Year Question Papers (1–3 PDFs)
            </h2>
            <p className="text-xs text-slate-500">
              Gemini extracts repeated topics, maps units/modules, and ranks
              high-priority exam areas.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full w-fit">
            {files.length} / 3 PDFs selected
          </span>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer transition ${
            isDragging
              ? "border-indigo-500 bg-indigo-50"
              : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50"
          }`}
        >
          <input
            type="file"
            accept=".pdf"
            multiple
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
            disabled={analyzing || files.length >= 3}
          />
          <Upload className="w-8 h-8 text-slate-400 mb-2" />
          <span className="text-sm font-medium text-slate-700">
            Drag & drop 1–3 PYQ PDFs here, or click to select
          </span>
          <span className="text-xs text-slate-400 mt-1">
            Supports multi-year question paper comparison
          </span>
        </label>

        {files.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {files.map((file) => (
              <div
                key={file.name}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-medium text-slate-700"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                <span>{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeFile(file.name)}
                  disabled={analyzing}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={files.length === 0 || analyzing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing PYQ Papers...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Analyze PYQ Papers
              </>
            )}
          </button>
        </div>
      </div>

      {report && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 mb-1">
                Exam Pattern Summary
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {report.subject_summary}
              </p>
            </div>
            <div className="bg-indigo-600 text-white rounded-2xl p-5 shadow-sm flex flex-col justify-center">
              <p className="text-xs uppercase tracking-wide text-indigo-200">
                Papers Analyzed
              </p>
              <p className="text-3xl font-bold mt-1">
                {report.total_papers_analyzed}
              </p>
              <p className="text-xs text-indigo-200 mt-1">
                {report.topics.length} distinct topics extracted
              </p>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Flame className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-amber-900">
                High-Priority Must-Study Topics
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {report.high_priority_topics.map((topic, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-white border border-amber-300 text-amber-900"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">
                Topic Frequency & Module Mapping
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                    <th className="py-3 px-4">Topic</th>
                    <th className="py-3 px-4">Unit / Module</th>
                    <th className="py-3 px-4">Frequency</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Sample Questions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {report.topics.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div>{item.topic}</div>
                        <div className="text-[11px] font-normal text-slate-400 mt-1">
                          {item.source_files.join(", ")}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {item.unit_module}
                      </td>
                      <td className="py-3.5 px-4 min-w-[140px]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 w-5">
                            {item.frequency}
                          </span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 rounded-full"
                              style={{
                                width: `${Math.round(
                                  (item.frequency / maxFrequency) * 100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            PRIORITY_STYLES[item.priority] ||
                            PRIORITY_STYLES.Low
                          }`}
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <ul className="list-disc pl-4 space-y-1">
                          {item.sample_questions.map((q, qIdx) => (
                            <li key={qIdx}>{q}</li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}