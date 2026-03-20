"use client";
import { useState } from "react";
import LabLayout from "@/components/LabLayout";
import ScoreGauge from "@/components/ScoreGauge";

const RELEVANT_ANSWER =
  "Submit Form W-77B to the Culture Team at least 2 weeks before your leave starts. NovaCorp provides 14 days of fully paid paternity leave that must be taken within 3 months of the child's birth.";

const IRRELEVANT_ANSWER =
  "NovaCorp has a comprehensive family support program with various leave options for employees. The company believes in work-life balance and supports employees during important life events. Please check the HR portal for more details on available programs.";

const QUESTION = "How do I apply for paternity leave?";

interface GeneratedQuestion {
  text: string;
  similarity: number;
}

interface EvalResult {
  generatedQuestions: GeneratedQuestion[];
  score: number;
  error?: string;
}

function SimilarityBar({ similarity, delay }: { similarity: number; delay: number }) {
  const pct = Math.round(similarity * 100);
  const color =
    pct >= 70
      ? "bg-green-500"
      : pct >= 40
      ? "bg-amber-500"
      : "bg-red-500";
  const textColor =
    pct >= 70
      ? "text-green-400"
      : pct >= 40
      ? "text-amber-400"
      : "text-red-400";

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 bg-gray-700 rounded-full h-2">
        <div
          className={`${color} h-2 rounded-full transition-all duration-700`}
          style={{ width: `${pct}%`, transitionDelay: `${delay}ms` }}
        />
      </div>
      <span className={`text-sm font-bold w-12 text-right ${textColor}`}>
        {pct}%
      </span>
    </div>
  );
}

export default function Lab3() {
  const [mode, setMode] = useState<"relevant" | "irrelevant">("relevant");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<"idle" | "generating" | "embedding" | "done">("idle");
  const [result, setResult] = useState<EvalResult | null>(null);

  const currentAnswer = mode === "relevant" ? RELEVANT_ANSWER : IRRELEVANT_ANSWER;

  const evaluate = async () => {
    setLoading(true);
    setStage("generating");
    setResult(null);

    try {
      setStage("generating");
      await new Promise((r) => setTimeout(r, 400));

      const res = await fetch("/api/evaluate/answer-relevancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: QUESTION,
          answer: currentAnswer,
        }),
      });
      const data = await res.json();

      setStage("embedding");
      await new Promise((r) => setTimeout(r, 300));

      if (data.error) {
        setResult({ generatedQuestions: [], score: 0, error: data.error });
      } else {
        setResult(data);
      }
      setStage("done");
    } catch {
      setResult({
        generatedQuestions: [],
        score: 0,
        error: "API call failed. Check your API key.",
      });
      setStage("done");
    }
    setLoading(false);
  };

  return (
    <LabLayout
      title="Lab 3: Answer Relevancy"
      subtitle="Does the answer actually address what was asked? An answer can be faithful but still miss the point."
      labColor="blue"
    >
      {/* Concept banner */}
      <div className="bg-blue-950/40 border border-blue-800/50 rounded-xl p-4 mb-6 flex items-start gap-3">
        <span className="text-2xl">🎯</span>
        <div>
          <div className="font-semibold text-blue-300 mb-1">
            Answer Relevancy: Does the answer address the question?
          </div>
          <div className="text-blue-200/70 text-sm">
            We generate questions FROM the answer, then measure cosine
            similarity between those generated questions and the original. If
            the answer directly addresses what was asked, the generated
            questions will be very similar to the original.
          </div>
        </div>
      </div>

      {/* Method explanation */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
          How It Works
        </div>
        <div className="flex items-start gap-3">
          {[
            {
              step: "1",
              color: "bg-blue-600",
              label: "Original Question",
              desc: "The user's actual question",
            },
            {
              step: "2",
              color: "bg-indigo-600",
              label: "Generate 3 Questions",
              desc: "GPT generates questions the answer would respond to",
            },
            {
              step: "3",
              color: "bg-purple-600",
              label: "Embed All",
              desc: "text-embedding-3-small converts all 4 questions to vectors",
            },
            {
              step: "4",
              color: "bg-pink-600",
              label: "Cosine Similarity",
              desc: "Average similarity = Answer Relevancy score",
            },
          ].map((s) => (
            <div key={s.step} className="flex-1 text-center">
              <div
                className={`w-8 h-8 ${s.color} rounded-full flex items-center justify-center text-white font-bold text-sm mx-auto mb-2`}
              >
                {s.step}
              </div>
              <div className="text-xs font-semibold text-white mb-1">
                {s.label}
              </div>
              <div className="text-xs text-gray-500">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Toggle */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => {
            setMode("relevant");
            setResult(null);
            setStage("idle");
          }}
          className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all border ${
            mode === "relevant"
              ? "bg-blue-700 border-blue-500 text-white"
              : "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500"
          }`}
        >
          Relevant Answer
        </button>
        <button
          onClick={() => {
            setMode("irrelevant");
            setResult(null);
            setStage("idle");
          }}
          className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all border ${
            mode === "irrelevant"
              ? "bg-red-700 border-red-500 text-white"
              : "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500"
          }`}
        >
          Irrelevant Answer
        </button>
      </div>

      {/* Question + Answer */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
        <div className="mb-3">
          <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">
            Question
          </div>
          <div className="text-white font-semibold">&ldquo;{QUESTION}&rdquo;</div>
        </div>
        <div>
          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
            Answer ({mode === "relevant" ? "Relevant" : "Irrelevant"})
          </div>
          <div
            className={`text-sm leading-relaxed p-3 rounded-lg ${
              mode === "relevant"
                ? "bg-blue-950/30 text-blue-100 border border-blue-800/30"
                : "bg-red-950/20 text-red-100 border border-red-800/30"
            }`}
          >
            {currentAnswer}
          </div>
        </div>
      </div>

      {/* Evaluate button */}
      <button
        onClick={evaluate}
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white py-3.5 rounded-xl font-bold text-base transition-all mb-6"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-gray-400 border-t-white rounded-full animate-spin" />
            {stage === "generating"
              ? "Generating reverse questions..."
              : "Computing cosine similarity..."}
          </span>
        ) : (
          "Evaluate Answer Relevancy →"
        )}
      </button>

      {/* Loading stages */}
      {loading && (
        <div className="bg-gray-900 border border-blue-800/30 rounded-xl p-4 mb-6">
          <div className="space-y-2">
            {[
              {
                key: "generating",
                label: "Generating 3 reverse questions from the answer...",
                done: stage !== "generating",
              },
              {
                key: "embedding",
                label: "Embedding all questions with text-embedding-3-small...",
                done: stage === "done",
              },
            ].map((s) => (
              <div key={s.key} className="flex items-center gap-2 text-xs">
                {s.done ? (
                  <span className="text-green-400">✓</span>
                ) : (
                  <span className="w-3 h-3 border border-blue-600 border-t-blue-300 rounded-full animate-spin" />
                )}
                <span
                  className={s.done ? "text-gray-500 line-through" : "text-blue-300"}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-5">
          {result.error ? (
            <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-4 text-red-300 text-sm">
              {result.error}
            </div>
          ) : (
            <>
              {/* Generated questions + similarity */}
              <div className="bg-gray-900 border border-blue-800/30 rounded-xl p-5">
                <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-4">
                  Generated Questions from the Answer
                </div>
                <div className="mb-4 p-3 rounded-lg bg-blue-950/20 border border-blue-800/30">
                  <div className="text-xs text-blue-400 font-semibold mb-1">
                    Original Question (the target)
                  </div>
                  <div className="text-sm text-white">{QUESTION}</div>
                </div>
                <div className="space-y-4">
                  {result.generatedQuestions.map((gq, i) => (
                    <div key={i}>
                      <div className="flex items-start justify-between gap-3 mb-1.5">
                        <div className="flex-1">
                          <div className="text-xs text-gray-500 mb-0.5">
                            Generated Q{i + 1}
                          </div>
                          <div className="text-sm text-gray-200">{gq.text}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-xs text-gray-500 w-20 flex-shrink-0">
                          Similarity:
                        </div>
                        <SimilarityBar
                          similarity={gq.similarity}
                          delay={i * 200}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Score */}
              <div className="bg-gray-900 border border-blue-800/30 rounded-xl p-5">
                <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-4">
                  Answer Relevancy Score
                </div>
                <div className="flex items-center gap-8">
                  <ScoreGauge
                    score={result.score}
                    label="Answer Relevancy"
                    size="lg"
                    color="#3b82f6"
                  />
                  <div className="flex-1">
                    <div className="text-xs text-gray-500 mb-2">Formula:</div>
                    <div className="font-mono text-sm text-blue-300 bg-gray-800 rounded-lg px-3 py-2 mb-3">
                      avg(cosine_similarity(original_q, generated_q_i))
                    </div>
                    <div
                      className={`text-sm leading-relaxed ${
                        result.score >= 0.7
                          ? "text-green-200"
                          : result.score >= 0.4
                          ? "text-amber-200"
                          : "text-red-200"
                      }`}
                    >
                      {result.score >= 0.7
                        ? "High relevancy — the answer directly addresses the question. The generated questions closely match the original."
                        : result.score >= 0.4
                        ? "Moderate relevancy — the answer partially addresses the question but drifts from the main point."
                        : "Low relevancy — the answer misses the question. The generated questions are quite different from the original, showing the answer talks about something else."}
                    </div>
                  </div>
                </div>
              </div>

              {/* Takeaway */}
              <div className="bg-yellow-950/30 border border-yellow-800/40 rounded-xl p-4 text-sm text-yellow-200/80">
                <span className="font-semibold text-yellow-300">Key Insight: </span>
                An answer can be{" "}
                <strong>completely faithful</strong> (no hallucinations) but still
                score{" "}
                <strong>low on relevancy</strong> if it talks around the question
                instead of answering it directly. You need BOTH metrics to fully
                evaluate answer quality.
              </div>
            </>
          )}
        </div>
      )}
    </LabLayout>
  );
}
