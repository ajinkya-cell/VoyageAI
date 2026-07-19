'use client';

import React from 'react';
import { ShieldCheck, Zap, AlertCircle } from 'lucide-react';

interface ScoreGaugeProps {
  score: number;
  confidence: 'Low' | 'Medium' | 'High';
  status: string;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({ score, confidence, status }) => {
  // SVG gauge circle calculations
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let colorClass = 'stroke-amber-500 text-amber-400';
  let badgeColor = 'bg-amber-500/10 border-amber-500/30 text-amber-400';
  let icon = <AlertCircle className="w-3.5 h-3.5" />;

  if (score >= 90) {
    colorClass = 'stroke-emerald-400 text-emerald-400';
    badgeColor = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400';
    icon = <Zap className="w-3.5 h-3.5" />;
  } else if (score >= 60) {
    colorClass = 'stroke-cyan-400 text-cyan-400';
    badgeColor = 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400';
    icon = <ShieldCheck className="w-3.5 h-3.5" />;
  } else if (score >= 30) {
    colorClass = 'stroke-blue-400 text-blue-400';
    badgeColor = 'bg-blue-500/15 border-blue-500/40 text-blue-400';
    icon = <ShieldCheck className="w-3.5 h-3.5" />;
  }

  const confidenceBadge = {
    Low: 'bg-zinc-800 text-zinc-400 border-zinc-700',
    Medium: 'bg-blue-900/40 text-blue-300 border-blue-700/50',
    High: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50'
  }[confidence];

  return (
    <div className="flex items-center gap-4 p-3 rounded-xl bg-[#090909] border border-white/5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]">
      {/* Radial Meter */}
      <div className="relative flex items-center justify-center w-24 h-24">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            className="stroke-zinc-800"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            className={`${colorClass} transition-all duration-700 ease-out`}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold tracking-tight text-white">{score}</span>
          <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-mono">/ 100</span>
        </div>
      </div>

      {/* Metric Breakdown */}
      <div className="flex flex-col justify-center space-y-2 flex-1">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${badgeColor}`}>
            {icon}
            {status}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
          <span>Confidence:</span>
          <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${confidenceBadge}`}>
            {confidence}
          </span>
        </div>

        <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden border border-white/5">
          <div
            className={`h-full transition-all duration-500 ${score >= 60 ? 'bg-gradient-to-r from-cyan-500 to-emerald-400' : 'bg-amber-500'}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    </div>
  );
};
