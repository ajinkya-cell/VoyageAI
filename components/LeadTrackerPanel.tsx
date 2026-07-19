'use client';

import React, { useState } from 'react';
import { Lead } from '@/lib/types';
import { ScoreGauge } from './ScoreGauge';
import { MapPin, Calendar, Users, Wallet, Heart, Phone, User, Mail, FileText, Code, CheckCircle, Clock } from 'lucide-react';

interface LeadTrackerPanelProps {
  lead: Lead | null;
  isAnalyzing: boolean;
}

export const LeadTrackerPanel: React.FC<LeadTrackerPanelProps> = ({ lead, isAnalyzing }) => {
  const [showJson, setShowJson] = useState(false);

  const customer = lead?.customer || { name: null, phone: null, email: null };
  const travel = lead?.travel || {
    destination: null,
    departureCity: null,
    travelDate: null,
    travellers: null,
    budget: null,
    duration: null,
    tripType: null,
    specialRequirements: null
  };
  const qual = lead?.qualification || {
    leadScore: 10,
    confidence: 'Low' as const,
    reason: 'Initial exploration.',
    summary: 'Awaiting user preferences...',
    isQualified: false,
    status: 'Exploring' as const
  };

  return (
    <div className="skeuo-bevel-card p-5 h-full flex flex-col justify-between overflow-y-auto space-y-5">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <h2 className="text-sm font-semibold tracking-wider text-zinc-200 uppercase font-mono">
            Live Intent Tracker
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {isAnalyzing && (
            <span className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono animate-pulse">
              <Clock className="w-3.5 h-3.5" />
              Scoring...
            </span>
          )}

          <button
            onClick={() => setShowJson(!showJson)}
            className={`px-2.5 py-1 text-xs rounded-lg flex items-center gap-1.5 font-mono transition ${
              showJson
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'bg-zinc-800 text-zinc-400 border border-white/5 hover:text-white'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            {showJson ? 'Card View' : 'JSON'}
          </button>
        </div>
      </div>

      {/* Score Gauge */}
      <ScoreGauge
        score={qual.leadScore}
        confidence={qual.confidence}
        status={qual.status}
      />

      {showJson ? (
        /* JSON View */
        <div className="flex-1 skeuo-inner-socket p-4 overflow-x-auto text-xs font-mono text-emerald-400 leading-relaxed">
          <pre>{JSON.stringify(lead, null, 2)}</pre>
        </div>
      ) : (
        /* Real-time Field Cards */
        <div className="flex-1 space-y-4">
          {/* Customer Contact Section */}
          <div className="skeuo-inner-socket p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <span>Customer Details</span>
              {qual.isQualified ? (
                <span className="flex items-center gap-1 text-emerald-400 text-[11px] lowercase">
                  <CheckCircle className="w-3.5 h-3.5" /> qualified lead
                </span>
              ) : (
                <span className="text-zinc-500 text-[11px]">pending contact</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="skeuo-input-well p-2.5 flex items-center gap-2.5">
                <User className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="overflow-hidden">
                  <p className="text-[10px] text-zinc-500 font-mono">Full Name</p>
                  <p className="text-xs font-semibold text-zinc-200 truncate">
                    {customer.name || <span className="text-zinc-600 italic">Not captured</span>}
                  </p>
                </div>
              </div>

              <div className="skeuo-input-well p-2.5 flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="overflow-hidden">
                  <p className="text-[10px] text-zinc-500 font-mono">Phone Number</p>
                  <p className="text-xs font-semibold text-zinc-200 truncate">
                    {customer.phone || <span className="text-zinc-600 italic">Not captured</span>}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Travel Requirements Section */}
          <div className="skeuo-inner-socket p-4 space-y-3">
            <div className="text-xs font-mono text-zinc-400 uppercase tracking-wider">
              Travel Requirements
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <FieldItem
                icon={<MapPin className="w-4 h-4 text-rose-400" />}
                label="Destination"
                value={travel.destination}
              />
              <FieldItem
                icon={<Heart className="w-4 h-4 text-purple-400" />}
                label="Trip Type"
                value={travel.tripType}
              />
              <FieldItem
                icon={<Calendar className="w-4 h-4 text-amber-400" />}
                label="Dates / Month"
                value={travel.travelDate}
              />
              <FieldItem
                icon={<Users className="w-4 h-4 text-blue-400" />}
                label="Travellers"
                value={travel.travellers ? `${travel.travellers} Person(s)` : null}
              />
              <FieldItem
                icon={<Wallet className="w-4 h-4 text-emerald-400" />}
                label="Budget"
                value={travel.budget}
              />
              <FieldItem
                icon={<MapPin className="w-4 h-4 text-orange-400" />}
                label="Departure City"
                value={travel.departureCity}
              />
            </div>
          </div>

          {/* AI Reason & Requirements Summary */}
          <div className="skeuo-inner-socket p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              AI Qualification Insight
            </div>
            <p className="text-xs text-zinc-300 bg-[#050505] p-2.5 rounded-lg border border-white/5 font-mono leading-relaxed">
              {qual.reason}
            </p>
            {qual.summary && (
              <p className="text-[11px] text-zinc-400 italic">
                "{qual.summary}"
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function FieldItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
  return (
    <div className="skeuo-input-well p-2.5 flex items-start gap-2.5">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="overflow-hidden">
        <p className="text-[10px] text-zinc-500 font-mono">{label}</p>
        <p className="text-xs font-medium text-zinc-200 truncate">
          {value || <span className="text-zinc-600 italic">Unspecified</span>}
        </p>
      </div>
    </div>
  );
}
