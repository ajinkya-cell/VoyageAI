import { Lead } from './types';

// In-memory global store to keep leads persistent across API hot-reloads during dev session
const globalForLeads = global as unknown as { leadsStore: Lead[] };
if (!globalForLeads.leadsStore) {
  globalForLeads.leadsStore = [];
}

export const leadsStore = globalForLeads.leadsStore;

export async function saveLead(lead: Lead): Promise<Lead> {
  const existingIndex = leadsStore.findIndex(l => l.conversationId === lead.conversationId);
  const now = new Date().toISOString();
  
  const updatedLead: Lead = {
    ...lead,
    updatedAt: now,
    createdAt: existingIndex >= 0 ? leadsStore[existingIndex].createdAt : now
  };

  if (existingIndex >= 0) {
    leadsStore[existingIndex] = updatedLead;
  } else {
    leadsStore.unshift(updatedLead);
  }

  // If Supabase / MongoDB environment variables are present, sync asynchronously
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
    try {
      // Lazy import or fetch to Supabase endpoint
      await fetch(`${process.env.SUPABASE_URL}/rest/v1/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': process.env.SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`,
          'Prefer': 'resolution=merge-duplicates'
        },
        body: JSON.stringify(updatedLead)
      });
    } catch (err) {
      console.warn('Supabase sync warning:', err);
    }
  }

  return updatedLead;
}

export async function getLeads(): Promise<Lead[]> {
  return leadsStore;
}

export async function getLeadByConversationId(conversationId: string): Promise<Lead | null> {
  return leadsStore.find(l => l.conversationId === conversationId) || null;
}

export async function deleteLead(conversationId: string): Promise<boolean> {
  const index = leadsStore.findIndex(l => l.conversationId === conversationId);
  if (index >= 0) {
    leadsStore.splice(index, 1);
    return true;
  }
  return false;
}
