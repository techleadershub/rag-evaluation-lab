"use client";
import { useState } from "react";
import LabLayout from "@/components/LabLayout";
import ScoreGauge from "@/components/ScoreGauge";

const CONTEXT = `SECTION 2: WELLNESS DAYS
Every NovaCorp employee receives 7.5 Wellness Days per quarter (non-transferable, non-encashable).
Wellness Days cannot be combined with annual leave.
Wellness Days must be approved by your direct manager at least 48 hours in advance.
Wellness Days expire at the end of each quarter — they do not roll over.

SECTION 3: PATERNITY LEAVE
NovaCorp offers 14 days of fully paid paternity leave.
To apply, employees must submit Form W-77B to the Culture Team at hr-culture@novacorp.internal.
Form W-77B must be submitted at least 2 weeks before the expected date of birth.
Paternity leave must be taken within 3 months of the child's birth.
Part-time employees are eligible for pro-rated paternity leave.

SECTION 5: REMOTE WORK POLICY
All employees at Level 3 and above may work remotely up to 3 days per week.
Level 1 and Level 2 employees may work remotely 1 day per week after completing 6 months of service.
Work-from-Mars Fridays are a special perk approved only for Level 6+ engineers — full remote with no check-ins required.
Remote work on public holidays is not counted as a remote day.

SECTION 9: HEALTH AND FITNESS BENEFITS
NovaCorp reimburses up to $500 per year for gym memberships and fitness classes.
Claims must be submitted via the benefits portal with receipts within 30 days of payment.
Eligible expenses include: gym memberships, yoga classes, swimming lessons, and sports equipment up to $100.
Mental health counseling sessions are fully covered — up to 12 sessions per year with any licensed counselor.`;

const GOOD_ANSWER = `NovaCorp employees receive 7.5 Wellness Days per quarter, which are non-transferable and non-encashable. These days must be approved by your direct manager at least 48 hours in advance. Wellness Days expire at the end of each quarter and cannot be carried forward. NovaCorp also reimburses up to $500 per year for gym memberships and fitness classes, and covers up to 12 mental health counseling sessions per year.`;

const BAD_ANSWER = `NovaCorp offers a comprehensive employee benefits package that includes unlimited wellness days per year, which can be combined with your annual leave for extended breaks. The company also provides a $1,000 annual fitness reimbursement and covers all mental health expenses without any session limits. Remote work is available to all employees regardless of level.`;

interface Claim {
  text: string;
  faithful: boolean;
  explanation: string;
}

interface EvalResult {
  claims: Claim[];
  score: number;
  error?: string;
}

export default function Lab2() {
  const [mode, setMode] = useState<"good" | "bad">("good");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EvalResult | null>(null);
  const [currentClaimIndex, setCurrentClaimIndex] = useState(-1);

  const currentAnswer = mode === "good" ? GOOD_ANSWER : BAD_ANSWER;

  const evaluate = async () => {
    setLoading(true);
    setResult(null);
    setCurrentClaimIndex(-1);

    try {
      const res = await fetch("/api/evaluate/faithfulness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "What are the benefits of working at NovaCorp?",
          context: CONTEXT,
          answer: currentAnswer,
        }),
      });
      const data = await res.json();

      if (data.error) {
        setResult({ claims: [], score: 0, error: data.error });
        setLoading(false);
        return;
      }

      // Animate claims appearing one by one
      setResult({ claims: [], score: data.score });
      for (let i = 0; i < data.claims.length; i++) {
        setCurrentClaimIndex(i);
        setResult({
          claims: data.claims.slice(0, i + 1),
          score: data.score,
        });
        await new Promise((r) => setTimeout(r, 600));
      }
      setCurrentClaimIndex(data.claims.length);
    } catch {
      setResult({ claims: [], score: 0, error: "API call failed. Check your API key." });
    }
    setLoading(false);
  };

  const faithfulClaims = result?.claims.filter((c) => c.faithful).length || 0;
  const totalClaims = result?.claims.length || 0;

  return (
    <LabLayout
      title="Lab 2: Faithfulness"
      subtitle="Does every claim in the answer come from the context? Faithfulness = faithful_claims / total_claims"
      labColor="purple"
    >
      {/* Concept banner */}
      <div className="bg-purple-950/40 border border-purple-800/50 rounded-xl p-4 mb-6 flex items-start gap-3">
        <span className="text-2xl">🔒</span>
        <div>
          <div className="font-semibold text-purple-300 mb-1">
            Faithfulness: Is the answer grounded in the context?
          </div>
          <div className="text-purple-200/70 text-sm">
            We extract every claim from the answer and check each one against
            the retrieved context. Claims not supported by context are
            hallucinations — even if they sound plausible.
          </div>
        </div>
      </div>

      {/* Formula */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6 text-center">
        <div className="text-xs text-gray-500 uppercase tracking-wider mb-2">
          The Formula
        </div>
        <div className="font-mono text-purple-300 text-base">
          Faithfulness = faithful_claims / total_claims
        </div>
        <div className="text-xs text-gray-500 mt-1">
          Each sentence in the answer is extracted as a claim and verified
          against the context
        </div>
      </div>

      {/* Mode toggle */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => {
            setMode("good");
            setResult(null);
            setCurrentClaimIndex(-1);
          }}
          className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all border ${
            mode === "good"
              ? "bg-green-700 border-green-500 text-white"
              : "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500"
          }`}
        >
          Good Answer (Faithful)
        </button>
        <button
          onClick={() => {
            setMode("bad");
            setResult(null);
            setCurrentClaimIndex(-1);
          }}
          className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all border ${
            mode === "bad"
              ? "bg-red-700 border-red-500 text-white"
              : "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500"
          }`}
        >
          Bad Answer (Hallucinated)
        </button>
      </div>

      {/* 3 panels */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {/* Panel 1: Context */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Panel 1 — Retrieved Context
          </div>
          <div className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap font-mono max-h-80 overflow-y-auto">
            {CONTEXT}
          </div>
        </div>

        {/* Panel 2: Answer with highlights */}
        <div className="bg-gray-900 border border-purple-800/30 rounded-xl p-4">
          <div className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-3">
            Panel 2 — Answer (with claim highlights)
          </div>
          <div className="text-xs text-gray-500 mb-3">
            Q: What are the benefits of working at NovaCorp?
          </div>
          {result && result.claims.length > 0 ? (
            <div className="space-y-1.5">
              {result.claims.map((claim, i) => (
                <div
                  key={i}
                  className={`px-2 py-1.5 rounded text-xs leading-relaxed transition-all duration-500 ${
                    i < currentClaimIndex
                      ? claim.faithful
                        ? "bg-green-950/60 border border-green-700/50 text-green-100"
                        : "bg-red-950/60 border border-red-700/50 text-red-100"
                      : "bg-gray-800/50 text-gray-400 border border-gray-700/30"
                  }`}
                >
                  <span className="mr-1">
                    {i < currentClaimIndex
                      ? claim.faithful
                        ? "✅"
                        : "❌"
                      : "⏳"}
                  </span>
                  {claim.text}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-gray-400 leading-relaxed">
              {currentAnswer}
            </div>
          )}
          {loading && (
            <div className="mt-3 flex items-center gap-2 text-xs text-purple-400">
              <div className="w-3 h-3 border-2 border-purple-600 border-t-purple-300 rounded-full animate-spin" />
              {result?.claims.length === 0
                ? "Extracting claims..."
                : "Verifying faithfulness..."}
            </div>
          )}
        </div>

        {/* Panel 3: Claim breakdown + score */}
        <div className="bg-gray-900 border border-purple-800/30 rounded-xl p-4">
          <div className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-3">
            Panel 3 — Claim Breakdown
          </div>

          {result ? (
            <>
              {/* Score gauge */}
              <div className="flex justify-center mb-4">
                <ScoreGauge
                  score={result.score}
                  label="Faithfulness"
                  size="md"
                  color="#a855f7"
                />
              </div>

              <div className="text-xs text-gray-500 mb-3 text-center">
                {faithfulClaims} of {totalClaims} claims faithful
              </div>

              {/* Claim list */}
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {result.claims.map((claim, i) => (
                  <div
                    key={i}
                    className={`p-2 rounded-lg text-xs border ${
                      claim.faithful
                        ? "bg-green-950/30 border-green-800/40"
                        : "bg-red-950/30 border-red-800/40"
                    }`}
                  >
                    <div className="flex items-start gap-1.5 mb-1">
                      <span>{claim.faithful ? "✅" : "❌"}</span>
                      <span
                        className={
                          claim.faithful ? "text-green-200" : "text-red-200"
                        }
                      >
                        {claim.text.length > 70
                          ? claim.text.slice(0, 70) + "..."
                          : claim.text}
                      </span>
                    </div>
                    <div className="text-gray-500 pl-5 italic">
                      {claim.explanation}
                    </div>
                  </div>
                ))}
              </div>

              {result.error && (
                <div className="text-red-400 text-xs mt-2">{result.error}</div>
              )}
            </>
          ) : (
            <div className="text-xs text-gray-600 italic">
              Run evaluation to see claim-by-claim breakdown
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-4 text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-green-700" />
          Faithful — supported by context
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-red-700" />
          Hallucinated — not in context
        </div>
      </div>

      {/* Evaluate button */}
      <button
        onClick={evaluate}
        disabled={loading}
        className="w-full bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 text-white py-3.5 rounded-xl font-bold text-base transition-all"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-gray-400 border-t-white rounded-full animate-spin" />
            {result?.claims.length === 0
              ? "Extracting claims..."
              : "Verifying faithfulness..."}
          </span>
        ) : (
          `Evaluate ${mode === "good" ? "Good" : "Bad"} Answer for Faithfulness →`
        )}
      </button>

      {/* Takeaway */}
      {result && !loading && result.claims.length > 0 && (
        <div
          className={`mt-6 rounded-xl p-4 border text-sm ${
            result.score >= 0.7
              ? "bg-green-950/30 border-green-800/40 text-green-200"
              : "bg-red-950/30 border-red-800/40 text-red-200"
          }`}
        >
          <strong>
            {result.score >= 0.7 ? "High Faithfulness:" : "Low Faithfulness:"}
          </strong>{" "}
          {result.score >= 0.7
            ? `${Math.round(result.score * 100)}% of claims are directly supported by the retrieved context. This answer is grounded.`
            : `Only ${Math.round(result.score * 100)}% of claims are supported by context. The rest are hallucinations — invented facts that sound plausible but aren't in the source.`}
        </div>
      )}
    </LabLayout>
  );
}
