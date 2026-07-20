'use client';

import React from 'react';
import { Sparkles, Play } from 'lucide-react';
import { PresetScenario } from '@/lib/types';

interface PresetPromptsProps {
  onSelectPreset: (scenario: PresetScenario) => void;
}

export const PRESETS: PresetScenario[] = [
  {
    id: 'bali-honeymoon',
    title: 'Honeymoon in Bali (Full Lead)',
    description: 'Rahul Verma planning a 2-adult honeymoon to Bali in Dec with Rs 2 Lakh budget.',
    badge: 'Score: 95',
    messages: [
      { role: 'user', content: "I'm planning a honeymoon in Bali this December." },
      { role: 'assistant', content: "That's exciting! Approximately how many people will be travelling?" },
      { role: 'user', content: "Two adults." },
      { role: 'assistant', content: "Great! Do you already have a budget in mind?" },
      { role: 'user', content: "Around Rs 2 lakh." },
      { role: 'assistant', content: "Perfect. If you'd like a travel consultant to help with personalized packages, may I have your name and contact number?" },
      { role: 'user', content: "Rahul Verma, +91 999999999" }
    ]
  },
  {
    id: 'early-contact',
    title: 'Unprompted Early Contact',
    description: 'User provides contact details in first message (+91 9876543210).',
    badge: 'Edge Case 1',
    messages: [
      { role: 'user', content: "Need help booking for 2 adults, here's my contact number +91 9876543210. What packages do you have?" }
    ]
  },
  {
    id: 'vague-inquiry',
    title: 'Generic Inquiry & Vague Dates',
    description: 'User asking general questions with vague travel window "sometime next year".',
    badge: 'Edge Case 2',
    messages: [
      { role: 'user', content: "Tell me about Bali." },
      { role: 'assistant', content: "Bali is famous for its serene beaches, spiritual temples, and vibrant culture! Are you planning a trip anytime soon?" },
      { role: 'user', content: "Maybe sometime next year with friends." }
    ]
  }
];

export const PresetPrompts: React.FC<PresetPromptsProps> = ({ onSelectPreset }) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 text-xs text-zinc-400 tracking-wide">
        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        Quick demo scenarios
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => onSelectPreset(preset)}
            className="skeuo-inner-socket p-3.5 text-left flex flex-col justify-between group hover:border-cyan-500/30 transition-all cursor-pointer"
          >
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-200 group-hover:text-cyan-300 leading-snug">
                  {preset.title}
                </span>
                <span className="text-[10px] shrink-0 px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 font-mono border border-white/5">
                  {preset.badge}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-2">
                {preset.description}
              </p>
            </div>

            <div className="mt-2.5 flex items-center text-[11px] text-cyan-400 gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
              <Play className="w-3 h-3 fill-current" />
              Load transcript
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
