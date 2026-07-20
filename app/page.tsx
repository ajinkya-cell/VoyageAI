'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useChat } from 'ai/react';
import { ChatMessage, Lead, PresetScenario } from '@/lib/types';
import { ChatConsole } from '@/components/ChatConsole';
import { LeadTrackerPanel } from '@/components/LeadTrackerPanel';
import { PresetPrompts } from '@/components/PresetPrompts';
import { LeadsModal } from '@/components/LeadsModal';
import { Compass, Database, Plus } from 'lucide-react';

const CHAT_STORAGE_KEY = 'voyageai_msgs';
const CID_STORAGE_KEY = 'voyageai_cid';
const LEAD_STORAGE_KEY = 'voyageai_lead';

export default function Home() {
  const [conversationId, setConversationId] = useState('conv_init');
  const [lead, setLead] = useState<Lead | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLeadsModalOpen, setIsLeadsModalOpen] = useState(false);
  const latestMessagesRef = useRef<ChatMessage[]>([]);

  const extractLead = useCallback(async (currentMessages: ChatMessage[]) => {
    if (!currentMessages || currentMessages.length < 2) return;
    const hasBothSides = currentMessages.some(m => m.role === 'user') && currentMessages.some(m => m.role === 'assistant');
    if (!hasBothSides) return;
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/extract-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: currentMessages,
          conversationId
        })
      });
      const data = await res.json();
      if (data && !data.error) {
        setLead(data);
        if (data.qualification?.leadScore >= 90 && (!lead || lead.qualification.leadScore < 90)) {
          if (typeof window !== 'undefined') {
            import('canvas-confetti').then((confettiModule) => {
              confettiModule.default({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
            }).catch(() => {});
          }
        }
      }
    } catch (err) {
      console.error('Failed to extract lead:', err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [conversationId, lead]);

  const { messages, input, handleInputChange, handleSubmit, setMessages, isLoading } = useChat({
    api: '/api/chat',
    body: { conversationId },
    onFinish: (lastMessage) => {
      const updatedMessages: ChatMessage[] = [
        ...latestMessagesRef.current,
        { id: lastMessage.id, role: 'assistant', content: lastMessage.content }
      ];
      latestMessagesRef.current = updatedMessages;
      extractLead(updatedMessages);
    }
  });

  useEffect(() => {
    const savedCid = localStorage.getItem(CID_STORAGE_KEY);
    const cid = savedCid || `conv_${Date.now()}`;
    setConversationId(cid);
    localStorage.setItem(CID_STORAGE_KEY, cid);

    try {
      const saved = localStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) {
        const parsed: ChatMessage[] = JSON.parse(saved);
        if (parsed.length > 0) {
          setMessages(parsed as any);
          latestMessagesRef.current = parsed;
        }
      }
    } catch {}

    try {
      const savedLead = localStorage.getItem(LEAD_STORAGE_KEY);
      if (savedLead) {
        const parsed: Lead = JSON.parse(savedLead);
        setLead(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    } else {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    }
  }, [messages]);

  useEffect(() => {
    if (lead) {
      localStorage.setItem(LEAD_STORAGE_KEY, JSON.stringify(lead));
    } else {
      localStorage.removeItem(LEAD_STORAGE_KEY);
    }
  }, [lead]);

  const handleSelectPreset = async (scenario: PresetScenario) => {
    const formattedMessages: ChatMessage[] = scenario.messages.map((m, idx) => ({
      id: `${scenario.id}_${idx}`,
      role: m.role,
      content: m.content
    }));
    latestMessagesRef.current = formattedMessages;
    setMessages(formattedMessages as unknown as ReturnType<typeof useChat>['messages']);
    await extractLead(formattedMessages);
  };

  const handleResetChat = () => {
    localStorage.removeItem(CHAT_STORAGE_KEY);
    localStorage.removeItem(LEAD_STORAGE_KEY);
    setMessages([]);
    setLead(null);
    latestMessagesRef.current = [];
    setConversationId(`conv_${Date.now()}`);
  };

  return (
    <div className="min-h-screen bg-[#0b0c0e] text-zinc-100 flex flex-col selection:bg-cyan-500 selection:text-black">
      <header className="skeuo-bevel-card rounded-2xl mt-3 px-4 py-2.5 sticky top-3 z-40 bg-[#171717]/95 backdrop-blur-md max-w-7xl w-full mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="skeuo-inner-socket w-8 h-8 flex items-center justify-center">
              <Compass className="w-4 h-4 text-cyan-400" />
            </div>
            <h1 className="text-base font-normal tracking-tight text-white" style={{ fontFamily: 'DotGothic16' }}>
              Voyage<span className="text-cyan-400">AI</span>
            </h1>
          </div>

          <nav className="flex items-center gap-2">
            <button
              onClick={handleResetChat}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-white/10 text-zinc-400 text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-700 hover:text-white transition"
            >
              <Plus className="w-3.5 h-3.5" />
              New Chat
            </button>
            <button
              onClick={() => setIsLeadsModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium flex items-center gap-1.5 hover:bg-emerald-500/20 transition"
            >
              <Database className="w-3.5 h-3.5" />
              Saved Leads
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 pb-12">
        <div className="lg:col-span-7 flex flex-col space-y-5">
          <div className="h-[550px] md:h-[600px]">
            <ChatConsole
              messages={(messages || []) as unknown as ChatMessage[]}
              input={input || ''}
              handleInputChange={handleInputChange}
              handleSubmit={(e) => {
                const text = input;
                handleSubmit(e);
                const nextMessages: ChatMessage[] = [
                  ...(latestMessagesRef.current),
                  { id: Date.now().toString(), role: 'user', content: text }
                ];
                latestMessagesRef.current = nextMessages;
              }}
              isLoading={isLoading}
              onResetChat={handleResetChat}
            />
          </div>

          <div>
            <PresetPrompts onSelectPreset={handleSelectPreset} />
          </div>
        </div>

        <div className="lg:col-span-5 h-[550px] md:h-[600px] lg:h-auto">
          <LeadTrackerPanel lead={lead} isAnalyzing={isAnalyzing} />
        </div>
      </main>

      <LeadsModal
        isOpen={isLeadsModalOpen}
        onClose={() => setIsLeadsModalOpen(false)}
      />
    </div>
  );
}
