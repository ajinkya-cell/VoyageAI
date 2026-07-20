'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Lead } from '@/lib/types';
import { Database, Download, X, Search, Trash2, Eye, MessageSquare } from 'lucide-react';

interface LeadsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LeadsModal: React.FC<LeadsModalProps> = ({ isOpen, onClose }) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leads');
      const data = await res.json();
      if (data.leads) {
        setLeads(data.leads);
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void fetchLeads();
    }
  }, [isOpen, fetchLeads]);

  const handleDelete = async (conversationId: string) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      await fetch(`/api/leads?conversationId=${conversationId}`, { method: 'DELETE' });
      setLeads(prev => prev.filter(l => l.conversationId !== conversationId));
      if (selectedLead?.conversationId === conversationId) {
        setSelectedLead(null);
      }
    } catch (err) {
      console.error('Failed to delete lead:', err);
    }
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(leads, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `leads_export_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  const filteredLeads = leads.filter(l => {
    const term = searchTerm.toLowerCase();
    return (
      (l.customer.name && l.customer.name.toLowerCase().includes(term)) ||
      (l.customer.phone && l.customer.phone.includes(term)) ||
      (l.travel.destination && l.travel.destination.toLowerCase().includes(term)) ||
      l.conversationId.toLowerCase().includes(term)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 md:p-6">
      <div className="skeuo-bevel-card max-w-5xl w-full h-[85vh] flex flex-col relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Captured Leads Database</h3>
              <p className="text-xs text-zinc-400">
                {leads.length} qualified lead(s) saved in memory/database
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExportJSON}
              disabled={leads.length === 0}
              className="px-3 py-1.5 text-xs font-mono rounded-lg border border-white/10 bg-zinc-800 text-zinc-200 hover:bg-zinc-700 flex items-center gap-2 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Layout */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Column: Leads List */}
          <div className="md:col-span-5 border-r border-white/10 flex flex-col p-4 space-y-3 overflow-hidden">
            <div className="skeuo-input-well p-2.5 flex items-center gap-2">
              <Search className="w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter by name, phone, destination..."
                className="w-full bg-transparent text-xs text-white focus:outline-none placeholder-zinc-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {loading ? (
                <div className="p-8 text-center text-xs text-zinc-500 font-mono">
                  Loading saved leads...
                </div>
              ) : filteredLeads.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500 font-mono">
                  No captured leads found.
                </div>
              ) : (
                filteredLeads.map((lead) => (
                  <div
                    key={lead.conversationId}
                    onClick={() => {
                      setSelectedLead(lead);
                      setShowTranscript(false);
                    }}
                    className={`p-3 rounded-xl cursor-pointer transition border ${
                      selectedLead?.conversationId === lead.conversationId
                        ? 'bg-zinc-800/80 border-cyan-500/40'
                        : 'skeuo-inner-socket hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-white">
                        {lead.customer.name || 'Anonymous Inquiry'}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                          lead.qualification.leadScore >= 90
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        }`}
                      >
                        Score: {lead.qualification.leadScore}
                      </span>
                    </div>

                    <div className="text-[11px] text-zinc-400 flex flex-wrap gap-x-3 gap-y-1 font-mono">
                      {lead.travel.destination && (
                        <span>📍 {lead.travel.destination}</span>
                      )}
                      {lead.travel.budget && (
                        <span>💰 {lead.travel.budget}</span>
                      )}
                      {lead.customer.phone && (
                        <span>📞 {lead.customer.phone}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Lead JSON Inspector & Transcript */}
          <div className="md:col-span-7 flex flex-col p-5 overflow-y-auto bg-[#070707]">
            {selectedLead ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      {selectedLead.customer.name || 'Lead Inspector'}
                    </h4>
                    <p className="text-[11px] text-zinc-400 font-mono">
                      ID: {selectedLead.conversationId}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowTranscript(!showTranscript)}
                      className="px-2.5 py-1 text-xs rounded-lg bg-zinc-800 border border-white/10 text-cyan-300 flex items-center gap-1 font-mono"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {showTranscript ? 'View JSON' : 'Transcript'}
                    </button>

                    <button
                      onClick={() => handleDelete(selectedLead.conversationId)}
                      className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {showTranscript ? (
                  /* Transcript View */
                  <div className="space-y-3">
                    <h5 className="text-xs font-mono uppercase text-zinc-400">
                      Full Conversation Transcript
                    </h5>
                    <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-2">
                      {selectedLead.transcript && selectedLead.transcript.length > 0 ? (
                        selectedLead.transcript.map((msg, i) => (
                          <div
                            key={i}
                            className={`p-3 rounded-lg text-xs ${
                              msg.role === 'user'
                                ? 'bg-cyan-950/40 border border-cyan-500/20 text-cyan-100 ml-4'
                                : 'bg-zinc-900 border border-white/5 text-zinc-200 mr-4'
                            }`}
                          >
                            <span className="font-mono font-bold uppercase text-[10px] text-zinc-400 block mb-1">
                              {msg.role}
                            </span>
                            {msg.content}
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-zinc-500 italic">No transcript saved for this lead.</p>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Formatted JSON Output */
                  <div className="skeuo-inner-socket p-4 overflow-x-auto text-xs font-mono text-emerald-400 leading-relaxed max-h-[55vh]">
                    <pre>{JSON.stringify(selectedLead, null, 2)}</pre>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-zinc-500">
                <Eye className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-xs font-mono">Select a lead from the list to inspect lead JSON and transcript.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
