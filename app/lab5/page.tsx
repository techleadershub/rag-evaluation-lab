"use client";
import { useState } from "react";
import LabLayout from "@/components/LabLayout";
import ScoreGauge from "@/components/ScoreGauge";

const SUGGESTED_QUESTIONS = [
  "How do I apply for paternity leave?",
  "How many wellness days do I get per quarter?",
  "Can Level 2 employees work from home?",
  "What is the gym reimbursement limit?",
  "What happens if I work on a public holiday?",
];

const GOLDEN_DATASET = [
  {
    question: "How many wellness days do I get at NovaCorp?",
    groundTruth:
      "Every NovaCorp employee receives 7.5 Wellness Days per quarter. They are non-transferable and non-encashable, and they expire at the end of each quarter.",
  },
  {
    question: "How do I apply for paternity leave?",
    groundTruth:
      "Submit Form W-77B to the Culture Team at hr-culture@novacorp.internal at least 2 weeks before the expected date of birth. NovaCorp offers 14 days of fully paid paternity leave.",
  },
  {
    question: "What is the gym reimbursement limit at NovaCorp?",
    groundTruth:
      "NovaCorp reimburses up to $500 per year for gym memberships and fitness classes. Claims must be submitted via the benefits portal with receipts within 30 days of payment.",
  },
  {
    question: "Can Level 2 employees work from home?",
    groundTruth:
      "Level 1 and Level 2 employees may work remotely 1 day per week after completing 6 months of service.",
  },
  {
    question: "What happens if I work on a public holiday?",
    groundTruth:
      "Employees working on public holidays receive double pay or a compensatory day off. The choice between double pay and comp-off must be made within 5 working days of the holiday.",
  },
];

interface Scores {
  faithfulness: number;
  answerRelevancy: number;
  contextPrecision: number;
  contextRecall: number;
  overall: number;
}

interface LiveResult {
  question: string;
  answer: string;
  scores: Scores;
  grade: string;
}

interface GoldenResult {
  question: string;
  answer: string;
  scores: Scores;
  grade: string;
}

function scoreColor(s: number): string {
  return s >= 0.7 ? "text-green-400" : s >= 0.4 ? "text-amber-400" : "text-red-400";
}
function scoreDot(s: number): string {
  return s >= 0.7 ? "🟢" : s >= 0.4 ? "🟡" : "🔴";
}
function gradeColor(g: string): string {
  if (g.startsWith("A")) return "text-green-400";
  if (g === "B") return "text-blue-400";
  if (g === "C") return "text-amber-400";
  return "text-red-400";
}

export default function Lab5() {
  // Section 1: Live eval
  const [question, setQuestion] = useState(SUGGESTED_QUESTIONS[0]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveResult, setLiveResult] = useState<LiveResult | null>(null);
  const [liveStage, setLiveStage] = useState<string>("");

  // Section 2: Golden dataset
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [batchResults, setBatchResults] = useState<GoldenResult[]>([]);
  const [batchDone, setBatchDone] = useState(false);

  // Section 1: Run live evaluation
  const runLiveEval = async () => {
    if (!question.trim()) return;
    setLiveLoading(true);
    setLiveResult(null);
    setLiveStage("Running RAG pipeline...");

    try {
      setLiveStage("Retrieving context chunks...");
      await new Promise((r) => setTimeout(r, 300));
      setLiveStage("Generating answer...");

      const res = await fetch("/api/evaluate/full-ragas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, groundTruth: "" }),
      });
      const data = await res.json();

      setLiveStage("Computing all 4 metrics in parallel...");
      await new Promise((r) => setTimeout(r, 300));

      if (data.error) {
        setLiveStage("Error: " + data.error);
      } else {
        setLiveResult(data);
        setLiveStage("Done");
      }
    } catch {
      setLiveStage("Error: API call failed. Check your API key.");
    }
    setLiveLoading(false);
  };

  // Section 2: Run batch golden dataset
  const runBatch = async () => {
    setBatchRunning(true);
    setBatchProgress(0);
    setBatchResults([]);
    setBatchDone(false);

    const results: GoldenResult[] = [];
    for (let i = 0; i < GOLDEN_DATASET.length; i++) {
      const item = GOLDEN_DATASET[i];
      try {
        const res = await fetch("/api/evaluate/full-ragas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: item.question,
            groundTruth: item.groundTruth,
          }),
        });
        const data = await res.json();
        results.push({
          question: item.question,
          answer: data.answer || "",
          scores: data.scores || {
            faithfulness: 0,
            answerRelevancy: 0,
            contextPrecision: 0,
            contextRecall: 0,
            overall: 0,
          },
          grade: data.grade || "F",
        });
      } catch {
        results.push({
          question: item.question,
          answer: "Error",
          scores: {
            faithfulness: 0,
            answerRelevancy: 0,
            contextPrecision: 0,
            contextRecall: 0,
            overall: 0,
          },
          grade: "F",
        });
      }
      setBatchResults([...results]);
      setBatchProgress(Math.round(((i + 1) / GOLDEN_DATASET.length) * 100));
    }

    setBatchDone(true);
    setBatchRunning(false);
  };

  // Aggregate stats
  const avg = (key: keyof Scores) =>
    batchResults.length
      ? batchResults.reduce((s, r) => s + r.scores[key], 0) / batchResults.length
      : 0;

  const passRate =
    batchResults.length > 0
      ? Math.round(
          (batchResults.filter((r) => r.scores.overall >= 0.7).length /
            batchResults.length) *
            100
        )
      : 0;

  const weakestMetric = batchDone
    ? (
        [
          { label: "Faithfulness", val: avg("faithfulness") },
          { label: "Answer Relevancy", val: avg("answerRelevancy") },
          { label: "Context Precision", val: avg("contextPrecision") },
          { label: "Context Recall", val: avg("contextRecall") },
        ] as { label: string; val: number }[]
      ).sort((a, b) => a.val - b.val)[0]
    : null;

  return (
    <LabLayout
      title="Lab 5: The Full RAGAS Scorecard"
      subtitle="All 4 metrics together. The complete evaluation pipeline — live queries, batch testing, and eval strategy."
      labColor="green"
    >
      {/* =========================================
          SECTION 1: Live Evaluation
      ========================================= */}
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 bg-green-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
            1
          </div>
          <h2 className="text-lg font-bold text-white">Live Evaluation</h2>
          <span className="text-xs text-gray-500">
            — Ask any question, see all 4 metrics
          </span>
        </div>

        <div className="bg-green-950/30 border border-green-800/50 rounded-xl p-4 mb-5 flex items-start gap-3">
          <span className="text-lg">📊</span>
          <div className="text-green-200/70 text-sm">
            Type any question about NovaCorp HR policy. The system runs full RAG
            retrieval, generates an answer, then computes all 4 RAGAS metrics in
            parallel. All 4 gauges animate to their scores simultaneously.
          </div>
        </div>

        {/* Suggested questions */}
        <div className="flex flex-wrap gap-2 mb-3">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => setQuestion(q)}
              className="px-3 py-1.5 bg-gray-800 hover:bg-green-900/50 text-gray-300 hover:text-white rounded-lg text-xs border border-gray-700 hover:border-green-600 transition-all"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="flex gap-3 mb-4">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && !liveLoading && runLiveEval()
            }
            placeholder="Ask anything about NovaCorp HR policy..."
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
          />
          <button
            onClick={runLiveEval}
            disabled={liveLoading || !question.trim()}
            className="px-6 py-3 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 rounded-lg font-bold transition-all whitespace-nowrap"
          >
            {liveLoading ? "Evaluating..." : "Evaluate →"}
          </button>
        </div>

        {/* Stage indicator */}
        {liveLoading && liveStage && (
          <div className="mb-4 bg-gray-900 border border-green-800/30 rounded-lg p-3 flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-green-600 border-t-green-300 rounded-full animate-spin flex-shrink-0" />
            <span className="text-sm text-green-300">{liveStage}</span>
          </div>
        )}

        {/* Results: 4 gauges + answer */}
        {liveResult && !liveLoading && (
          <div className="space-y-4">
            {/* 4 gauges */}
            <div className="bg-gray-900 border border-green-800/30 rounded-xl p-5">
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
                RAGAS Scorecard
              </div>
              <div className="grid grid-cols-5 gap-4 items-center">
                <ScoreGauge
                  score={liveResult.scores.faithfulness}
                  label="Faithfulness"
                  size="md"
                  color="#a855f7"
                />
                <ScoreGauge
                  score={liveResult.scores.answerRelevancy}
                  label="Answer Relevancy"
                  size="md"
                  color="#3b82f6"
                />
                <ScoreGauge
                  score={liveResult.scores.contextPrecision}
                  label="Context Precision"
                  size="md"
                  color="#f97316"
                />
                <ScoreGauge
                  score={liveResult.scores.contextRecall}
                  label="Context Recall"
                  size="md"
                  color="#f59e0b"
                />
                <div className="text-center">
                  <div
                    className={`text-5xl font-black ${gradeColor(liveResult.grade)}`}
                  >
                    {liveResult.grade}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {Math.round(liveResult.scores.overall * 100)}% overall
                  </div>
                </div>
              </div>
            </div>

            {/* Generated answer */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                Generated Answer
              </div>
              <div className="text-sm text-gray-200 leading-relaxed">
                {liveResult.answer}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =========================================
          SECTION 2: Golden Dataset
      ========================================= */}
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 bg-green-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
            2
          </div>
          <h2 className="text-lg font-bold text-white">Golden Dataset</h2>
          <span className="text-xs text-gray-500">
            — Batch evaluation on 5 curated Q&A pairs
          </span>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-4">
          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Golden Test Set ({GOLDEN_DATASET.length} questions)
          </div>
          <div className="space-y-2">
            {GOLDEN_DATASET.map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 bg-gray-800/50 rounded-lg px-3 py-2"
              >
                <span className="text-xs text-gray-500 w-5 flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="text-xs text-white font-medium">
                    {item.question}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                    Ground truth: {item.groundTruth}
                  </div>
                </div>
                {batchResults[i] && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                      batchResults[i].scores.overall >= 0.7
                        ? "bg-green-900/60 text-green-300"
                        : batchResults[i].scores.overall >= 0.5
                        ? "bg-amber-900/60 text-amber-300"
                        : "bg-red-900/60 text-red-300"
                    }`}
                  >
                    {batchResults[i].grade} ({Math.round(batchResults[i].scores.overall * 100)}%)
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Progress */}
        {batchRunning && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-300">
                Evaluating golden test set...
              </span>
              <span className="text-sm font-bold text-green-400">
                {batchProgress}%
              </span>
            </div>
            <div className="bg-gray-700 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${batchProgress}%` }}
              />
            </div>
          </div>
        )}

        <button
          onClick={runBatch}
          disabled={batchRunning}
          className="w-full bg-green-600 hover:bg-green-500 disabled:bg-gray-700 text-white py-3.5 rounded-xl font-bold text-base transition-all mb-4"
        >
          {batchRunning
            ? "⏳ Running Evaluation Suite..."
            : "Run Evaluation Suite →"}
        </button>

        {/* Results table */}
        {batchDone && batchResults.length > 0 && (
          <div className="space-y-4">
            <div className="bg-gray-900 border border-green-700/40 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Results Table
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="text-left px-4 py-2 text-gray-500 font-semibold">
                        Question
                      </th>
                      <th className="text-center px-3 py-2 text-purple-400 font-semibold">
                        Faithfulness
                      </th>
                      <th className="text-center px-3 py-2 text-blue-400 font-semibold">
                        Relevancy
                      </th>
                      <th className="text-center px-3 py-2 text-orange-400 font-semibold">
                        Precision
                      </th>
                      <th className="text-center px-3 py-2 text-amber-400 font-semibold">
                        Recall
                      </th>
                      <th className="text-center px-3 py-2 text-green-400 font-semibold">
                        Grade
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {batchResults.map((r, i) => (
                      <tr
                        key={i}
                        className={
                          r.scores.overall < 0.5 ? "bg-red-950/10" : ""
                        }
                      >
                        <td className="px-4 py-3 text-gray-300 max-w-xs">
                          <span className="line-clamp-1">{r.question}</span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={scoreColor(r.scores.faithfulness)}>
                            {scoreDot(r.scores.faithfulness)}{" "}
                            {Math.round(r.scores.faithfulness * 100)}%
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={scoreColor(r.scores.answerRelevancy)}>
                            {scoreDot(r.scores.answerRelevancy)}{" "}
                            {Math.round(r.scores.answerRelevancy * 100)}%
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={scoreColor(r.scores.contextPrecision)}
                          >
                            {scoreDot(r.scores.contextPrecision)}{" "}
                            {Math.round(r.scores.contextPrecision * 100)}%
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={scoreColor(r.scores.contextRecall)}>
                            {scoreDot(r.scores.contextRecall)}{" "}
                            {Math.round(r.scores.contextRecall * 100)}%
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`font-bold text-sm ${gradeColor(r.grade)}`}
                          >
                            {r.grade}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
                <div
                  className={`text-3xl font-bold mb-1 ${
                    passRate >= 80
                      ? "text-green-400"
                      : passRate >= 60
                      ? "text-amber-400"
                      : "text-red-400"
                  }`}
                >
                  {passRate}%
                </div>
                <div className="text-xs text-gray-500">Pass Rate (&ge;70%)</div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
                <div className="text-3xl font-bold text-green-400 mb-1">
                  {Math.round(avg("overall") * 100)}%
                </div>
                <div className="text-xs text-gray-500">Average Overall Score</div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
                <div className="text-base font-bold text-red-400 mb-1">
                  {weakestMetric?.label}
                </div>
                <div className="text-xs text-gray-500">
                  Weakest Metric ({Math.round((weakestMetric?.val || 0) * 100)}%)
                </div>
              </div>
            </div>

            {weakestMetric && (
              <div className="bg-amber-950/30 border border-amber-800/40 rounded-xl p-4 text-sm text-amber-200/80">
                <span className="font-semibold text-amber-300">
                  Recommendation:{" "}
                </span>
                {weakestMetric.label === "Faithfulness"
                  ? "Your RAG system is generating hallucinations. Strengthen your system prompt to restrict answers to retrieved context only."
                  : weakestMetric.label === "Answer Relevancy"
                  ? "Answers are drifting from the questions. Review your prompt to ensure it instructs the LLM to directly answer what was asked."
                  : weakestMetric.label === "Context Precision"
                  ? "Too many irrelevant chunks are being retrieved. Reduce Top-K or improve your chunking strategy."
                  : "Retrieval is missing important information. Increase Top-K, reduce chunk size, or try hybrid search."}
              </div>
            )}
          </div>
        )}
      </div>

      {/* =========================================
          SECTION 3: Offline vs Online Concept
      ========================================= */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 bg-green-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
            3
          </div>
          <h2 className="text-lg font-bold text-white">
            Offline vs Online Evaluation
          </h2>
          <span className="text-xs text-gray-500">
            — Two complementary strategies
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Offline */}
          <div className="bg-green-950/20 border border-green-800/40 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">🧪</span>
              <span className="text-green-300 font-bold">
                Offline Evaluation
              </span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">
              Run before you deploy. Use a{" "}
              <span className="text-green-300 font-semibold">
                golden test set
              </span>{" "}
              — curated Q&A pairs with known correct answers.
            </p>
            <div className="space-y-2">
              {[
                "Run on every code change",
                "Catch regressions before deploy",
                "Compare configs head-to-head",
                "Reproducible, stable baselines",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-xs text-gray-300">
                  <span className="text-green-500">✓</span>
                  {item}
                </div>
              ))}
            </div>

            {/* Animated pipeline */}
            <div className="mt-4 bg-gray-900 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="bg-green-900/60 text-green-300 px-2 py-0.5 rounded">
                  Golden Set
                </span>
                <span className="text-gray-600">→</span>
                <span className="bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded">
                  RAG
                </span>
                <span className="text-gray-600">→</span>
                <span className="bg-purple-900/60 text-purple-300 px-2 py-0.5 rounded">
                  Score
                </span>
                <span className="text-gray-600">→</span>
                <span className="bg-gray-700 text-gray-300 px-2 py-0.5 rounded">
                  Pass/Fail
                </span>
              </div>
            </div>
          </div>

          {/* Online */}
          <div className="bg-teal-950/20 border border-teal-800/40 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">📡</span>
              <span className="text-teal-300 font-bold">Online Evaluation</span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">
              Run in production. Evaluate{" "}
              <span className="text-teal-300 font-semibold">
                real user queries
              </span>{" "}
              as they arrive. Catch quality drops before users complain.
            </p>
            <div className="space-y-2">
              {[
                "Monitor live traffic continuously",
                "Alert when scores drop below threshold",
                "Identify problematic query patterns",
                "Track metrics over time",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-xs text-gray-300">
                  <span className="text-teal-500">✓</span>
                  {item}
                </div>
              ))}
            </div>

            {/* Animated pipeline */}
            <div className="mt-4 bg-gray-900 rounded-lg p-3">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="bg-teal-900/60 text-teal-300 px-2 py-0.5 rounded">
                  User Query
                </span>
                <span className="text-gray-600">→</span>
                <span className="bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded">
                  RAG
                </span>
                <span className="text-gray-600">→</span>
                <span className="bg-purple-900/60 text-purple-300 px-2 py-0.5 rounded">
                  Score
                </span>
                <span className="text-gray-600">→</span>
                <span className="bg-red-900/60 text-red-300 px-2 py-0.5 rounded animate-pulse">
                  Alert?
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Key difference */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 text-center">
            The Key Difference
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="text-center">
              <div className="text-3xl mb-2">🧪</div>
              <div className="font-semibold text-green-300 mb-1">
                Offline: Known Answers
              </div>
              <div className="text-xs text-gray-500 leading-relaxed">
                You have the ground truth. You can compute exact recall. Used to
                prevent regressions and compare experiments.
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-2">📡</div>
              <div className="font-semibold text-teal-300 mb-1">
                Online: Unknown Answers
              </div>
              <div className="text-xs text-gray-500 leading-relaxed">
                No ground truth available. Use faithfulness + relevancy only.
                Statistical sampling and LLM-as-judge at scale.
              </div>
            </div>
          </div>
          <div className="mt-4 border-t border-gray-800 pt-4 text-center text-xs text-gray-500">
            Use <span className="text-green-400">offline evaluation</span> to
            build confidence before deploy. Use{" "}
            <span className="text-teal-400">online evaluation</span> to maintain
            quality after deploy. Both are necessary.
          </div>
        </div>
      </div>
    </LabLayout>
  );
}
