import Link from "next/link";

const labs = [
  {
    id: 1,
    path: "/lab1",
    icon: "🧪",
    color: "red",
    title: "Why Gut Feel Fails",
    desc: "Compare pairs of answers — pick which one is better. Then see the scores. The confident-sounding one is often wrong.",
    tag: "The Problem",
  },
  {
    id: 2,
    path: "/lab2",
    icon: "🔒",
    color: "purple",
    title: "Faithfulness",
    desc: "See each sentence in an answer highlighted green (grounded) or red (hallucinated). Watch faithfulness scoring live.",
    tag: "Answer Quality",
  },
  {
    id: 3,
    path: "/lab3",
    icon: "🎯",
    color: "blue",
    title: "Answer Relevancy",
    desc: "An answer can be faithful but miss the point. Watch reverse-question generation and cosine similarity scoring.",
    tag: "Answer Quality",
  },
  {
    id: 4,
    path: "/lab4",
    icon: "📌",
    color: "orange",
    title: "Context Precision & Recall",
    desc: "Did retrieval fetch the right chunks? Precision shows noise vs signal. Recall shows what was missed entirely.",
    tag: "Retrieval Quality",
  },
  {
    id: 5,
    path: "/lab5",
    icon: "📊",
    color: "green",
    title: "The Full RAGAS Scorecard",
    desc: "All 4 metrics together. Run live evaluation, batch-test a golden dataset, and understand offline vs online eval.",
    tag: "The Payoff",
  },
];

const colorMap: Record<string, {
  border: string;
  iconBg: string;
  badge: string;
  num: string;
}> = {
  red: {
    border: "border-red-800/40 hover:border-red-600/60",
    iconBg: "bg-red-600",
    badge: "bg-red-900/50 text-red-300",
    num: "text-red-500",
  },
  purple: {
    border: "border-purple-800/40 hover:border-purple-600/60",
    iconBg: "bg-purple-600",
    badge: "bg-purple-900/50 text-purple-300",
    num: "text-purple-500",
  },
  blue: {
    border: "border-blue-800/40 hover:border-blue-600/60",
    iconBg: "bg-blue-600",
    badge: "bg-blue-900/50 text-blue-300",
    num: "text-blue-500",
  },
  orange: {
    border: "border-orange-800/40 hover:border-orange-600/60",
    iconBg: "bg-orange-600",
    badge: "bg-orange-900/50 text-orange-300",
    num: "text-orange-500",
  },
  green: {
    border: "border-green-800/40 hover:border-green-600/60",
    iconBg: "bg-green-600",
    badge: "bg-green-900/50 text-green-300",
    num: "text-green-500",
  },
};

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Hero */}
      <div className="border-b border-gray-800 bg-gray-900">
        <div className="max-w-5xl mx-auto px-8 py-16 text-center">
          <div className="text-xs font-bold text-purple-400 uppercase tracking-widest mb-4">
            Interactive Learning Lab
          </div>
          <h1 className="text-5xl font-black mb-4 bg-gradient-to-r from-white via-purple-200 to-green-400 bg-clip-text text-transparent">
            RAG Evaluation Lab
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto mb-8">
            Learn to measure what matters — systematically evaluate every RAG
            response with real metrics, not gut feel.
          </p>
          <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" />
              Faithfulness
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
              Answer Relevancy
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange-500 inline-block" />
              Context Precision
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
              Context Recall
            </span>
          </div>
        </div>
      </div>

      {/* Labs grid */}
      <div className="max-w-5xl mx-auto px-8 py-12">
        <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-6 text-center">
          Follow the labs in order for the full story
        </div>
        <div className="grid grid-cols-1 gap-4">
          {labs.map((lab) => {
            const c = colorMap[lab.color];
            return (
              <Link key={lab.id} href={lab.path}>
                <div
                  className={`group bg-gray-900 border ${c.border} rounded-xl p-6 flex items-center gap-6 transition-all hover:bg-gray-900/80 cursor-pointer`}
                >
                  <div
                    className={`text-5xl font-black ${c.num} opacity-30 group-hover:opacity-60 transition-all w-14 text-center flex-shrink-0`}
                  >
                    {String(lab.id).padStart(2, "0")}
                  </div>
                  <div
                    className={`w-12 h-12 rounded-xl ${c.iconBg} flex items-center justify-center text-2xl flex-shrink-0`}
                  >
                    {lab.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${c.badge}`}
                      >
                        {lab.tag}
                      </span>
                    </div>
                    <div className="font-bold text-white text-lg">{lab.title}</div>
                    <div className="text-gray-400 text-sm mt-1">{lab.desc}</div>
                  </div>
                  <div className="text-gray-600 group-hover:text-white transition-all text-2xl flex-shrink-0">
                    →
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Story arc */}
        <div className="mt-12 bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="text-center font-bold text-white mb-6">The Story Arc</div>
          <div className="flex items-center justify-between">
            <div className="text-center flex-1">
              <div className="text-2xl mb-2">🧪</div>
              <div className="text-xs text-red-400 font-semibold">Lab 1</div>
              <div className="text-xs text-gray-500 mt-1">Gut feel fails</div>
            </div>
            <div className="text-gray-600 text-xl">→</div>
            <div className="text-center flex-1">
              <div className="text-2xl mb-2">🔒</div>
              <div className="text-xs text-purple-400 font-semibold">Lab 2</div>
              <div className="text-xs text-gray-500 mt-1">Faithfulness</div>
            </div>
            <div className="text-gray-600 text-xl">→</div>
            <div className="text-center flex-1">
              <div className="text-2xl mb-2">🎯</div>
              <div className="text-xs text-blue-400 font-semibold">Lab 3</div>
              <div className="text-xs text-gray-500 mt-1">Answer Relevancy</div>
            </div>
            <div className="text-gray-600 text-xl">→</div>
            <div className="text-center flex-1">
              <div className="text-2xl mb-2">📌</div>
              <div className="text-xs text-orange-400 font-semibold">Lab 4</div>
              <div className="text-xs text-gray-500 mt-1">Context Quality</div>
            </div>
            <div className="text-gray-600 text-xl">→</div>
            <div className="text-center flex-1">
              <div className="text-2xl mb-2">📊</div>
              <div className="text-xs text-green-400 font-semibold">Lab 5</div>
              <div className="text-xs text-gray-500 mt-1">Full Scorecard</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
