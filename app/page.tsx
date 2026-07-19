'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useChat } from 'ai/react';
import { ChatMessage, Lead, PresetScenario } from '@/lib/types';
import { ChatConsole } from '@/components/ChatConsole';
import { LeadTrackerPanel } from '@/components/LeadTrackerPanel';
import { PresetPrompts } from '@/components/PresetPrompts';
import { ApiKeyModal } from '@/components/ApiKeyModal';
import { LeadsModal } from '@/components/LeadsModal';
import { Compass, Database, Key, Sparkles, ShieldCheck, Github, Video } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function Home() {
  const [conversationId] = useState<string>(() => `conv_${Math.floor(10000 + Math.random() * 90000)}`);
  const [apiKey, setApiKey] = useState<string>('');
  const [lead, setLead] = useState<Lead | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isLeadsModalOpen, setIsLeadsModalOpen] = useState(false);

  // Load API Key from localStorage if saved
  useEffect(() => {
    const savedKey = localStorage.getItem('GEMINI_API_KEY');
    if (savedKey) setApiKey(savedKey);
  }, []);

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('GEMINI_API_KEY', key);
  };

  // Vercel AI SDK useChat Hook
  const { messages, input, handleInputChange, handleSubmit, setMessages, isLoading } = useChat({
    api: '/api/chat',
    body: {
      conversationId,
      apiKey
    },
    onFinish: () => {
      // Trigger Lead Extraction whenever assistant finishes responding
      extractLead(messages);
    },
    onError: (err) => {
      console.error('Chat error:', err);
      if (err.message?.includes('Missing API Key')) {
        setIsApiKeyModalOpen(true);
      }
    }
  });

  // Extract lead parameters and calculate score
  const extractLead = useCallback(async (currentMessages: any[]) => {
    if (currentMessages.length === 0) return;
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/extract-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: currentMessages,
          conversationId,
          apiKey
        })
      });
      const data = await res.json();
      if (data && !data.error) {
        setLead(data);
        // Confetti effect if lead achieves Hot Lead status
        if (data.qualification?.leadScore >= 90 && (!lead || lead.qualification.leadScore < 90)) {
          confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
        }
      }
    } catch (err) {
      console.error('Failed to extract lead:', err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [conversationId, apiKey, lead]);

  // Handle Preset Scenarios
  const handleSelectPreset = async (scenario: PresetScenario) => {
    const formattedMessages: ChatMessage[] = scenario.messages.map((m, idx) => ({
      id: `${scenario.id}_${idx}`,
      role: m.role,
      content: m.content
    }));
    
    setMessages(formattedMessages as any);
    await extractLead(formattedMessages);
  };

  const handleResetChat = () => {
    setMessages([]);
    setLead(null);
  };

  return (
    <div className="min-h-screen bg-[#0b0c0e] text-zinc-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* Top Header Deck */}
      <header className="skeuo-bevel-card rounded-none border-x-0 border-t-0 p-4 sticky top-0 z-40 bg-[#171717]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-emerald-400 p-0.5 shadow-lg">
              <div className="w-full h-full bg-[#171717] rounded-[14px] flex items-center justify-center">
                <Compass className="w-5 h-5 text-cyan-400 animate-pulse" />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white">
                  VOYAGE<span className="text-cyan-400">AI</span>
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono">
                  v2.5 Lead Gen
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-mono">
                AI Travel Consultant & Lead Qualification System
              </p>
            </div>
          </div>

          {/* Action Header Controls */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsLeadsModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-medium flex items-center gap-2 hover:bg-emerald-500/20 transition"
            >
              <Database className="w-4 h-4" />
              Saved Leads
            </button>

            <button
              onClick={() => setIsApiKeyModalOpen(true)}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-mono font-medium flex items-center gap-2 transition ${
                apiKey
                  ? 'bg-zinc-800 border-white/10 text-zinc-300 hover:text-white'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-400 animate-pulse'
              }`}
            >
              <Key className="w-4 h-4" />
              {apiKey ? 'API Key Set' : 'Configure Gemini Key'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">
        {/* Left Column: Chat Console & Demo Scenarios */}
        <div className="lg:col-span-7 flex flex-col space-y-4 h-[calc(100vh-130px)]">
          <div className="flex-1 overflow-hidden">
            <ChatConsole
              messages={messages as any}
              input={input}
              handleInputChange={handleInputChange}
              handleSubmit={(e) => {
                handleSubmit(e);
                setTimeout(() => extractLead([...messages, { role: 'user', content: input }]), 300);
              }}
              isLoading={isLoading}
              onResetChat={handleResetChat}
              onSendCustomPrompt={(prompt) => {
                setMessages([...messages, { id: Date.now().toString(), role: 'user', content: prompt }] as any);
              }}
              onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
              hasApiKey={Boolean(apiKey)}
            />
          </div>

          <PresetPrompts onSelectPreset={handleSelectPreset} />
        </div>

        {/* Right Column: Real-time Live Captured Fields Side Panel */}
        <div className="lg:col-span-5 h-[calc(100vh-130px)]">
          <LeadTrackerPanel lead={lead} isAnalyzing={isAnalyzing} />
        </div>
      </main>

      {/* Modals */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        apiKey={apiKey}
        onSaveKey={handleSaveApiKey}
      />

      <LeadsModal
        isOpen={isLeadsModalOpen}
        onClose={() => setIsLeadsModalOpen(false)}
      />
    </div>
  );
}
