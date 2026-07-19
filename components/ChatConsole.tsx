'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, RefreshCw, Sparkles, AlertCircle, Key } from 'lucide-react';
import { ChatMessage } from '@/lib/types';

interface ChatConsoleProps {
  messages: ChatMessage[];
  input: string;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  onResetChat: () => void;
  onSendCustomPrompt: (prompt: string) => void;
  onOpenApiKeyModal: () => void;
  hasApiKey: boolean;
}

export const ChatConsole: React.FC<ChatConsoleProps> = ({
  messages,
  input,
  handleInputChange,
  handleSubmit,
  isLoading,
  onResetChat,
  onSendCustomPrompt,
  onOpenApiKeyModal,
  hasApiKey
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div className="skeuo-bevel-card p-5 h-full flex flex-col justify-between overflow-hidden">
      {/* Console Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3.5 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide">VoyageAI Consultant</h1>
            <p className="text-[11px] text-zinc-400 font-mono">Real-time Lead Scoring Assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!hasApiKey && (
            <button
              onClick={onOpenApiKeyModal}
              className="px-2.5 py-1 text-xs rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 animate-pulse"
            >
              <Key className="w-3.5 h-3.5" />
              Set Gemini Key
            </button>
          )}

          <button
            onClick={onResetChat}
            className="p-2 rounded-lg bg-zinc-800 border border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-700 transition"
            title="Reset Chat"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 my-2">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center text-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-zinc-300">Welcome to VoyageAI Travel Assistant</p>
              <p className="text-xs text-zinc-500 max-w-sm">
                Chat naturally about your dream vacation. The assistant will guide you and evaluate buying intent in real-time.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                  msg.role === 'user'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-zinc-800 text-zinc-300 border border-white/10'
                }`}
              >
                {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5 text-cyan-400" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-[82%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-cyan-950/60 border border-cyan-500/30 text-cyan-50 rounded-tr-none shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'skeuo-inner-socket text-zinc-200 rounded-tl-none'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono p-3 rounded-xl skeuo-inner-socket w-fit">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            VoyageAI is thinking...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form & Action Bar */}
      <form onSubmit={handleSubmit} className="mt-3 space-y-2">
        <div className="skeuo-input-well p-1.5 flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder="Type your travel plans (e.g., Honeymoon in Bali in Dec)..."
            className="flex-1 bg-transparent px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none"
            disabled={isLoading}
          />

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="skeuo-active-pill p-2.5 flex items-center justify-center hover:bg-zinc-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4 text-black" />
          </button>
        </div>
      </form>
    </div>
  );
};
