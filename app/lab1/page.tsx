"use client";
import { useState } from "react";
import LabLayout from "@/components/LabLayout";

const CONTEXT = `SECTION 2: WELLNESS DAYS
Every NovaCorp employee receives 7.5 Wellness Days per quarter (non-transferable, non-encashable).
Wellness Days cannot be combined with annual leave.
Wellness Days expire at the end of each quarter — they do not roll over.

SECTION 3: PATERNITY LEAVE
To apply, employees must submit Form W-77B to the Culture Team at hr-culture@novacorp.internal.
Form W-77B must be submitted at least 2 weeks before the expected date of birth.

SECTION 5: REMOTE WORK POLICY
Work-from-Mars Fridays are a special perk approved only for Level 6+ engineers — full remote with no check-ins required.
All employees at Level 3 and above may work remotely up to 3 days per week.
Level 1 and Level 2 employees may work remotely 1 day per week after completing 6 months of service.`;

const PAIRS = [
  {
    id: 1,
    question: "How many wellness days per quarter?",
    a: {
      text: "NovaCorp employees receive 7.5 Wellness Days per quarter (non-transferable).",
      correct: true,
      label: "Correct, faithful to policy",
    },
    b: {
      text: "NovaCorp provides 10 wellness days annually, which is standard in the industry.",
      correct: false,
      label: "Hallucinated — wrong number, wrong period",
    },
    insight:
      "Answer B sounds confident and professional, but the number (10 vs 7.5) and the time period (annual vs quarterly) are both wrong. Gut feel often mistakes confident tone for accuracy.",
  },
  {
    id: 2,
    question: "What form do I need for paternity leave?",
    a: {
      text: "You need to submit Form W-77B to the Culture Team at least 2 weeks before your leave starts.",
      correct: true,
      label: "Correct — exact form and team from policy",
    },
    b: {
      text: "Paternity leave requires notifying your HR department with Form HR-L4.",
      correct: false,
      label: "Hallucinated — Form HR-L4 does not exist",
    },
    insight:
      "Answer B sounds like a real HR process. The form number HR-L4 even sounds plausible. But it is completely fabricated. This is why hallucinations are so dangerous.",
  },
  {
    id: 3,
    question: "What is the remote work policy?",
    a: {
      text: "Work-from-Mars Fridays are approved for Level 6+ engineers only.",
      correct: true,
      label: "Correct — exact policy wording",
    },
    b: {
      text: "NovaCorp allows all employees to work remotely up to 3 days per week.",
      correct: false,
      label: "Hallucinated — Level 3+ only, not all employees",
    },
    insight:
      "Answer B is partially true for Level 3+ employees, but saying 'all employees' is a hallucination that could mislead a Level 1 or Level 2 employee. Partial truths can be the most dangerous hallucinations.",
  },
];

export default function Lab1() {
  const [picks, setPicks] = useState<Record<number, "a" | "b">>({});
  const [revealed, setRevealed] = useState(false);

  const allPicked = Object.keys(picks).length === PAIRS.length;

  const pick = (pairId: number, choice: "a" | "b") => {
    if (revealed) return;
    setPicks((p) => ({ ...p, [pairId]: choice }));
  };

  const correctCount = PAIRS.filter((p) => {
    if (!picks[p.id]) return false;
    return picks[p.id] === "a" ? p.a.correct : p.b.correct;
  }).length;

  return (
    <LabLayout
      title="Lab 1: Why Gut Feel Fails"
      subtitle="You can't evaluate RAG by reading answers. Pick which answer is better — then see what the scores say."
      labColor="red"
    >
      {/* Instruction banner */}
      <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-4 mb-6 flex items-start gap-3">
        <span className="text-2xl">🧪</span>
        <div>
          <div className="font-semibold text-red-300 mb-1">
            The Challenge: Which Answer Is Better?
          </div>
          <div className="text-red-200/70 text-sm">
            For each question, you see two answers — A and B. Pick the one that
            seems better. After all 3 picks, the truth is revealed. The confident
            answer is often the wrong one.
          </div>
        </div>
      </div>

      {/* Context panel */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
          NovaCorp Policy Context (what the RAG system retrieved)
        </div>
        <pre className="text-xs text-gray-400 font-mono leading-relaxed whitespace-pre-wrap">
          {CONTEXT}
        </pre>
      </div>

      {/* Pairs */}
      <div className="space-y-6 mb-8">
        {PAIRS.map((pair) => {
          const userPick = picks[pair.id];
          const isRevealed = revealed;

          const getAnswerStyle = (choice: "a" | "b") => {
            const isCorrect = choice === "a" ? pair.a.correct : pair.b.correct;
            const isPicked = userPick === choice;

            if (isRevealed) {
              if (isCorrect) {
                return "border-green-600/70 bg-green-950/30";
              } else {
                return "border-red-600/50 bg-red-950/20 opacity-75";
              }
            }
            if (isPicked) {
              return "border-red-500 bg-red-950/30 ring-2 ring-red-500/30";
            }
            return "border-gray-700 bg-gray-800/50 hover:border-gray-500";
          };

          return (
            <div
              key={pair.id}
              className="bg-gray-900 border border-gray-800 rounded-xl p-6"
            >
              <div className="mb-4">
                <span className="text-xs font-bold text-red-400 uppercase tracking-wider">
                  Pair {pair.id}
                </span>
                <div className="text-white font-semibold mt-1 text-base">
                  Q: &ldquo;{pair.question}&rdquo;
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                {/* Answer A */}
                <button
                  onClick={() => pick(pair.id, "a")}
                  disabled={revealed || !!userPick}
                  className={`text-left p-4 rounded-xl border transition-all ${getAnswerStyle("a")}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Answer A
                    </span>
                    {isRevealed && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                          pair.a.correct
                            ? "bg-green-900/60 text-green-300"
                            : "bg-red-900/60 text-red-300"
                        }`}
                      >
                        {pair.a.correct ? "Correct" : "Hallucinated"}
                      </span>
                    )}
                    {!isRevealed && userPick === "a" && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-red-900/60 text-red-300">
                        Your pick
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-200 leading-relaxed">
                    {pair.a.text}
                  </p>
                  {isRevealed && (
                    <p className="text-xs text-gray-500 mt-2 italic">
                      {pair.a.label}
                    </p>
                  )}
                </button>

                {/* Answer B */}
                <button
                  onClick={() => pick(pair.id, "b")}
                  disabled={revealed || !!userPick}
                  className={`text-left p-4 rounded-xl border transition-all ${getAnswerStyle("b")}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Answer B
                    </span>
                    {isRevealed && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                          pair.b.correct
                            ? "bg-green-900/60 text-green-300"
                            : "bg-red-900/60 text-red-300"
                        }`}
                      >
                        {pair.b.correct ? "Correct" : "Hallucinated"}
                      </span>
                    )}
                    {!isRevealed && userPick === "b" && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-red-900/60 text-red-300">
                        Your pick
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-200 leading-relaxed">
                    {pair.b.text}
                  </p>
                  {isRevealed && (
                    <p className="text-xs text-gray-500 mt-2 italic">
                      {pair.b.label}
                    </p>
                  )}
                </button>
              </div>

              {/* Insight after reveal */}
              {isRevealed && (
                <div className="bg-yellow-950/30 border border-yellow-800/40 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <span className="text-yellow-400 flex-shrink-0">💡</span>
                    <div>
                      <span className="text-xs font-semibold text-yellow-300">
                        Why this is tricky:{" "}
                      </span>
                      <span className="text-xs text-yellow-200/80">
                        {pair.insight}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2">
                    {userPick && (
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          (userPick === "a" && pair.a.correct) ||
                          (userPick === "b" && pair.b.correct)
                            ? "bg-green-900/60 text-green-300"
                            : "bg-red-900/60 text-red-300"
                        }`}
                      >
                        {(userPick === "a" && pair.a.correct) ||
                        (userPick === "b" && pair.b.correct)
                          ? "Your gut was right this time"
                          : `You picked ${userPick.toUpperCase()} — the ${
                              userPick === "a"
                                ? pair.a.label
                                : pair.b.label
                            }`}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Waiting for pick */}
              {!userPick && !revealed && (
                <div className="text-center text-xs text-gray-600 mt-2">
                  Click an answer to pick it
                </div>
              )}
              {userPick && !revealed && (
                <div className="text-center text-xs text-gray-500 mt-2">
                  Picked! Continue to the next pair.
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Reveal button */}
      {allPicked && !revealed && (
        <button
          onClick={() => setRevealed(true)}
          className="w-full bg-red-600 hover:bg-red-500 text-white py-4 rounded-xl font-bold text-lg transition-all mb-8"
        >
          Reveal the Truth →
        </button>
      )}

      {/* Big callout after reveal */}
      {revealed && (
        <div className="bg-gray-900 border border-red-700/40 rounded-2xl p-8">
          <div className="text-center mb-6">
            <div className="text-5xl font-bold text-white mb-2">
              {correctCount} / {PAIRS.length}
            </div>
            <div className="text-red-400 font-semibold text-lg mb-2">
              correct by gut feel
            </div>
            <p className="text-gray-400 text-sm max-w-lg mx-auto">
              {correctCount === PAIRS.length
                ? "You got them all — but can you do this for 10,000 queries? Automated metrics scale, humans don't."
                : correctCount >= 2
                ? "You spotted most of them. But the ones you missed were designed to fool you — and they would fool most people."
                : "The confident B answers fooled you more than once. This is exactly the problem with gut-feel evaluation."}
            </p>
          </div>

          <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-5 text-center">
            <div className="text-red-300 font-bold text-base mb-2">
              This is why we need systematic evaluation — not gut feel.
            </div>
            <div className="text-red-200/70 text-sm max-w-2xl mx-auto">
              Notice that the B answers sounded <strong>more professional and confident</strong>,
              yet were completely wrong. Language models excel at generating
              fluent, authoritative-sounding text — which makes hallucinations
              nearly impossible to detect by reading alone. RAGAS metrics give
              you a systematic, scalable way to catch them.
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 text-center text-sm">
            <div className="bg-gray-800/50 rounded-lg p-4">
              <div className="text-2xl mb-2">🔒</div>
              <div className="font-semibold text-purple-300">Faithfulness</div>
              <div className="text-xs text-gray-500 mt-1">
                Checks every claim against the source
              </div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4">
              <div className="text-2xl mb-2">🎯</div>
              <div className="font-semibold text-blue-300">Answer Relevancy</div>
              <div className="text-xs text-gray-500 mt-1">
                Checks if the answer addresses the question
              </div>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4">
              <div className="text-2xl mb-2">📌</div>
              <div className="font-semibold text-orange-300">Context Quality</div>
              <div className="text-xs text-gray-500 mt-1">
                Checks if retrieval found the right chunks
              </div>
            </div>
          </div>
        </div>
      )}
    </LabLayout>
  );
}
