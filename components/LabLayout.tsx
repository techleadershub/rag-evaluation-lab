"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const labs = [
  { id: 1, path: "/lab1", label: "Why Gut Feel Fails", icon: "🧪", color: "red" },
  { id: 2, path: "/lab2", label: "Faithfulness", icon: "🔒", color: "purple" },
  { id: 3, path: "/lab3", label: "Answer Relevancy", icon: "🎯", color: "blue" },
  { id: 4, path: "/lab4", label: "Context Quality", icon: "📌", color: "orange" },
  { id: 5, path: "/lab5", label: "Full RAGAS Scorecard", icon: "📊", color: "green" },
];

const colorMap: Record<string, {
  iconBg: string;
  activeBg: string;
  activeBorder: string;
  text: string;
}> = {
  red: {
    iconBg: "bg-red-600",
    activeBg: "bg-red-950/50",
    activeBorder: "border-l-2 border-red-500",
    text: "text-red-400",
  },
  purple: {
    iconBg: "bg-purple-600",
    activeBg: "bg-purple-950/50",
    activeBorder: "border-l-2 border-purple-500",
    text: "text-purple-400",
  },
  blue: {
    iconBg: "bg-blue-600",
    activeBg: "bg-blue-950/50",
    activeBorder: "border-l-2 border-blue-500",
    text: "text-blue-400",
  },
  orange: {
    iconBg: "bg-orange-600",
    activeBg: "bg-orange-950/50",
    activeBorder: "border-l-2 border-orange-500",
    text: "text-orange-400",
  },
  green: {
    iconBg: "bg-green-600",
    activeBg: "bg-green-950/50",
    activeBorder: "border-l-2 border-green-500",
    text: "text-green-400",
  },
};

export default function LabLayout({
  children,
  title,
  subtitle,
  labColor = "indigo",
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  labColor?: string;
}) {
  const pathname = usePathname();

  const headerBorderMap: Record<string, string> = {
    red: "border-red-900/50",
    purple: "border-purple-900/50",
    blue: "border-blue-900/50",
    orange: "border-orange-900/50",
    green: "border-green-900/50",
    indigo: "border-indigo-900/50",
  };

  const headerBorder = headerBorderMap[labColor] || "border-gray-800";

  return (
    <div className="flex min-h-screen bg-gray-950">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-gray-900 border-r border-gray-800 flex flex-col z-10">
        <div className="p-5 border-b border-gray-800">
          <Link href="/">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">
              RAG Evaluation Lab
            </div>
            <div className="text-sm text-gray-500">NovaCorp HR Policy Demo</div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {labs.map((lab) => {
            const isActive = pathname === lab.path;
            const c = colorMap[lab.color];
            return (
              <Link key={lab.id} href={lab.path}>
                <div
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all cursor-pointer ${
                    isActive
                      ? `${c.activeBg} ${c.activeBorder}`
                      : "hover:bg-gray-800"
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-md flex items-center justify-center text-sm flex-shrink-0 text-white ${c.iconBg}`}
                  >
                    {lab.icon}
                  </span>
                  <div>
                    <div className="text-xs text-gray-500">Lab {lab.id}</div>
                    <div
                      className={`text-sm font-medium leading-tight ${
                        isActive ? c.text : "text-gray-200"
                      }`}
                    >
                      {lab.label}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <div className="text-xs text-gray-600">Powered by GPT-4o-mini</div>
          <div className="text-xs text-gray-600">+ text-embedding-3-small</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 flex-1 min-h-screen flex flex-col">
        <header className={`bg-gray-900 border-b ${headerBorder} px-8 py-5`}>
          <h1 className="text-2xl font-bold text-white">{title}</h1>
          {subtitle && (
            <p className="text-gray-400 mt-1 text-sm">{subtitle}</p>
          )}
        </header>
        <div className="flex-1 p-8">{children}</div>
      </main>
    </div>
  );
}
