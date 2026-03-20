"use client";
import { useEffect, useState } from "react";

interface ScoreGaugeProps {
  score: number; // 0 to 1
  label: string;
  size?: "sm" | "md" | "lg";
  color?: string; // override auto-color
}

export default function ScoreGauge({ score, label, size = "md", color }: ScoreGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setAnimatedScore(score);
    }, 100);
    return () => clearTimeout(timeout);
  }, [score]);

  const pct = Math.round(animatedScore * 100);

  // Auto-color based on score
  const autoColor =
    score >= 0.7 ? "#22c55e" : score >= 0.4 ? "#f59e0b" : "#ef4444";
  const strokeColor = color || autoColor;

  const autoTextColor =
    score >= 0.7
      ? "text-green-400"
      : score >= 0.4
      ? "text-amber-400"
      : "text-red-400";

  const label2 =
    score >= 0.7
      ? "Good"
      : score >= 0.4
      ? "Fair"
      : "Poor";

  // Arc geometry
  const radius = 40;
  const circumference = Math.PI * radius; // half circle arc length = π*r
  const arcLength = animatedScore * circumference;

  const sizeMap = {
    sm: { w: 120, h: 70, fontSize: "10", numSize: "12" },
    md: { w: 160, h: 90, fontSize: "11", numSize: "14" },
    lg: { w: 200, h: 115, fontSize: "12", numSize: "18" },
  };
  const dim = sizeMap[size];

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 100 60"
        width={dim.w}
        height={dim.h}
        className="overflow-visible"
      >
        {/* Background arc */}
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke="#374151"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Colored arc */}
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
          style={{ transition: "stroke-dasharray 1s ease-in-out" }}
        />
        {/* Percentage text */}
        <text
          x="50"
          y="46"
          textAnchor="middle"
          fill="white"
          fontSize={dim.numSize}
          fontWeight="bold"
          fontFamily="inherit"
        >
          {pct}%
        </text>
      </svg>
      <div className="text-center mt-1">
        <div className="text-xs font-bold text-gray-300">{label}</div>
        <div className={`text-xs font-semibold mt-0.5 ${autoTextColor}`}>
          {label2}
        </div>
      </div>
    </div>
  );
}
