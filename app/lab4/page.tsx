"use client";
import { useState } from "react";
import LabLayout from "@/components/LabLayout";
import ScoreGauge from "@/components/ScoreGauge";

const EXAMPLE_QUESTIONS = [
  {
    q: "How do I apply for paternity leave?",
    gt: "Submit Form W-77B to the Culture Team at hr-culture@novacorp.internal at least 2 weeks before the expected date of birth. NovaCorp offers 14 days of fully paid paternity leave that must be taken within 3 months of the child's birth.",
    chunks: [
      "NovaCorp offers 14 days of fully paid paternity leave. To apply, employees must submit Form W-77B to the Culture Team at hr-culture@novacorp.internal.",
      "Form W-77B must be submitted at least 2 weeks before the expected date of birth. Paternity leave must be taken within 3 months of the child's birth.",
      "Part-time employees are eligible for pro-rated paternity leave.",
      "NovaCorp offers 26 weeks of fully paid maternity leave. Maternity leave begins 2 weeks before the expected delivery date automatically.",
      "Performance reviews are conducted twice a year — in June and December. Ratings of 4 and 5 are eligible for bonuses ranging from 10% to 30% of annual salary.",
    ],
  },
  {
    q: "How many wellness days do I get per quarter?",
    gt: "Every NovaCorp employee receives 7.5 Wellness Days per quarter. They are non-transferable and non-encashable. Wellness Days expire at the end of each quarter and do not roll over.",
    chunks: [
      "Every NovaCorp employee receives 7.5 Wellness Days per quarter (non-transferable, non-encashable).",
      "Wellness Days cannot be combined with annual leave. Wellness Days expire at the end of each quarter — they do not roll over.",
      "Wellness Days must be approved by your direct manager at least 48 hours in advance.",
      "Free basement parking is available for all full-time employees (Levels 1–6). Parking passes must be obtained from the Admin team on the ground floor.",
      "NovaCorp reimburses up to $500 per year for gym memberships and fitness classes.",
    ],
  },
  {
    q: "What is the gym reimbursement limit?",
    gt: "NovaCorp reimburses up to $500 per year for gym memberships and fitness classes. Claims must be submitted via the benefits portal with receipts within 30 days of payment.",
    chunks: [
      "NovaCorp reimburses up to $500 per year for gym memberships and fitness classes. Claims must be submitted via the benefits portal with receipts within 30 days of payment.",
      "Eligible expenses include: gym memberships, yoga classes, swimming lessons, and sports equipment up to $100.",
      "Mental health counseling sessions are fully covered — up to 12 sessions per year with any licensed counselor.",
      "NovaCorp observes 12 public holidays per year. Employees working on public holidays receive double pay or a compensatory day off.",
      "Level 1 and Level 2 employees may work remotely 1 day per week after completing 6 months of service.",
    ],
  },
];

interface ChunkResult {
  text: string;
  useful: boolean;
  reason: string;
}
interface SentenceResult {
  text: string;
  covered: boolean;
  reason: string;
}
interface EvalResult {
  precision: { chunks: ChunkResult[]; score: number };
  recall: { sentences: SentenceResult[]; score: number };
  error?: string;
}

export default function Lab4() {
  const [selectedQ, setSelectedQ] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EvalResult | null>(null);

  const current = EXAMPLE_QUESTIONS[selectedQ];

  const evaluate = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/evaluate/context-quality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: current.q,
          retrievedChunks: current.chunks,
          groundTruthAnswer: current.gt,
        }),
      });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({
        precision: { chunks: [], score: 0 },
        recall: { sentences: [], score: 0 },
        error: "API call failed. Check your API key.",
      });
    }
    setLoading(false);
  };

  return (
    <LabLayout
      title="Lab 4: Context Precision & Recall"
      subtitle="Did retrieval find the right chunks? Precision checks for noise. Recall checks for missing information."
      labColor="orange"
    >
      {/* Concept banners */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-orange-950/30 border border-orange-800/40 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">📌</span>
            <span className="text-orange-300 font-bold text-sm">
              Context Precision
            </span>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed mb-3">
            Of what we retrieved, how much was actually useful?{" "}
            <span className="text-orange-300 font-semibold">
              Irrelevant chunks dilute the context and confuse the LLM.
            </span>
          </p>
          <div className="bg-gray-800/60 rounded-lg p-2.5 font-mono text-xs text-orange-300">
            Precision = useful_chunks / total_chunks
          </div>
        </div>
        <div className="bg-amber-950/30 border border-amber-800/40 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">📡</span>
            <span className="text-amber-300 font-bold text-sm">
              Context Recall
            </span>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed mb-3">
            Of everything needed to answer, how much did we find?{" "}
            <span className="text-amber-300 font-semibold">
              Missing facts lead to incomplete or hallucinated answers.
            </span>
          </p>
          <div className="bg-gray-800/60 rounded-lg p-2.5 font-mono text-xs text-amber-300">
            Recall = covered_sentences / total_sentences
          </div>
        </div>
      </div>

      {/* Question chips */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
          Select a Question
        </div>
        <div className="flex flex-col gap-2 mb-4">
          {EXAMPLE_QUESTIONS.map((item, i) => (
            <button
              key={i}
              onClick={() => {
                setSelectedQ(i);
                setResult(null);
              }}
              className={`w-full text-left text-sm px-4 py-2.5 rounded-lg border transition-all ${
                selectedQ === i
                  ? "bg-orange-900/40 border-orange-600 text-white"
                  : "bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-500"
              }`}
            >
              {item.q}
            </button>
          ))}
        </div>

        {/* Preview retrieved chunks */}
        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
          Retrieved Chunks ({current.chunks.length} chunks)
        </div>
        <div className="space-y-1.5">
          {current.chunks.map((chunk, i) => (
            <div
              key={i}
              className="bg-gray-800/50 border border-gray-700/40 rounded-lg p-2.5 flex items-start gap-2"
            >
              <span className="text-xs text-gray-500 font-bold w-5 flex-shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                {chunk}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Evaluate button */}
      <button
        onClick={evaluate}
        disabled={loading}
        className="w-full bg-orange-600 hover:bg-orange-500 disabled:bg-gray-700 text-white py-3.5 rounded-xl font-bold text-base transition-all mb-6"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-gray-400 border-t-white rounded-full animate-spin" />
            Evaluating Context Quality...
          </span>
        ) : (
          "Evaluate Context Quality →"
        )}
      </button>

      {/* Results */}
      {result && (
        <div className="space-y-5">
          {result.error ? (
            <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-4 text-red-300 text-sm">
              {result.error}
            </div>
          ) : (
            <>
              {/* Score gauges */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-orange-950/20 border border-orange-800/30 rounded-xl p-5 text-center">
                  <ScoreGauge
                    score={result.precision.score}
                    label="Context Precision"
                    size="lg"
                    color="#f97316"
                  />
                  <div className="text-xs text-gray-500 mt-2">
                    {result.precision.chunks.filter((c) => c.useful).length} of{" "}
                    {result.precision.chunks.length} chunks are useful
                  </div>
                </div>
                <div className="bg-amber-950/20 border border-amber-800/30 rounded-xl p-5 text-center">
                  <ScoreGauge
                    score={result.recall.score}
                    label="Context Recall"
                    size="lg"
                    color="#f59e0b"
                  />
                  <div className="text-xs text-gray-500 mt-2">
                    {result.recall.sentences.filter((s) => s.covered).length} of{" "}
                    {result.recall.sentences.length} facts covered
                  </div>
                </div>
              </div>

              {/* Two column detail */}
              <div className="grid grid-cols-2 gap-4">
                {/* Precision panel */}
                <div className="bg-gray-900 border border-orange-800/30 rounded-xl p-5">
                  <div className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-4">
                    📌 Context Precision — Chunk-by-Chunk
                  </div>
                  <div className="space-y-2">
                    {result.precision.chunks.map((chunk, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border transition-all ${
                          chunk.useful
                            ? "bg-green-950/30 border-green-700/40"
                            : "bg-red-950/30 border-red-700/40 opacity-80"
                        }`}
                      >
                        <div className="flex items-start gap-2 mb-1">
                          <div
                            className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                              chunk.useful
                                ? "bg-green-700 text-white"
                                : "bg-red-700 text-white"
                            }`}
                          >
                            {chunk.useful ? "✓" : "✗"}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs text-gray-500 font-bold">
                                Chunk {i + 1}
                              </span>
                              <span
                                className={`text-xs px-1.5 py-0.5 rounded-full ${
                                  chunk.useful
                                    ? "bg-green-900/60 text-green-300"
                                    : "bg-red-900/60 text-red-300"
                                }`}
                              >
                                {chunk.useful ? "Useful" : "Noise"}
                              </span>
                            </div>
                            <div className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                              {chunk.text}
                            </div>
                            {chunk.reason && (
                              <div className="text-xs text-gray-600 mt-1 italic">
                                {chunk.reason}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recall panel */}
                <div className="bg-gray-900 border border-amber-800/30 rounded-xl p-5">
                  <div className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-4">
                    📡 Context Recall — Fact Coverage
                  </div>
                  <div className="text-xs text-gray-500 mb-3">
                    Ground truth broken into facts:
                  </div>
                  <div className="space-y-2">
                    {result.recall.sentences.map((s, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border ${
                          s.covered
                            ? "bg-green-950/30 border-green-700/40"
                            : "bg-red-950/30 border-red-700/40"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="flex-shrink-0 text-sm mt-0.5">
                            {s.covered ? "✅" : "❌"}
                          </span>
                          <div>
                            <div
                              className={`text-xs leading-relaxed ${
                                s.covered ? "text-green-100" : "text-red-100"
                              }`}
                            >
                              {s.text}
                            </div>
                            {s.reason && (
                              <div className="text-xs text-gray-500 mt-1 italic">
                                {s.reason}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {result.recall.sentences.some((s) => !s.covered) && (
                    <div className="mt-4 bg-amber-950/30 border border-amber-800/40 rounded-lg p-3 text-xs text-amber-200/80">
                      <span className="font-semibold text-amber-300">
                        How to improve recall:{" "}
                      </span>
                      Increase Top-K to retrieve more chunks, use smaller chunk
                      sizes to capture granular facts, or use hybrid search to
                      catch keyword matches.
                    </div>
                  )}
                </div>
              </div>

              {/* Insight */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                  Precision vs Recall Trade-off
                </div>
                <div className="grid grid-cols-3 gap-4 text-center text-sm">
                  <div className="bg-green-950/20 rounded-lg p-3 border border-green-800/30">
                    <div className="font-semibold text-green-300 mb-1">
                      High Precision
                    </div>
                    <div className="text-xs text-gray-500">
                      Every retrieved chunk is relevant. No noise to confuse the
                      LLM.
                    </div>
                  </div>
                  <div className="bg-blue-950/20 rounded-lg p-3 border border-blue-800/30">
                    <div className="font-semibold text-blue-300 mb-1">
                      High Recall
                    </div>
                    <div className="text-xs text-gray-500">
                      All necessary information was retrieved. No missing facts.
                    </div>
                  </div>
                  <div className="bg-purple-950/20 rounded-lg p-3 border border-purple-800/30">
                    <div className="font-semibold text-purple-300 mb-1">
                      The Goal
                    </div>
                    <div className="text-xs text-gray-500">
                      Balance both. More chunks = higher recall, lower
                      precision. Tune Top-K.
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </LabLayout>
  );
}
