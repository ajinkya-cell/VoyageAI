export interface CustomerDetails {
  name: string | null;
  phone: string | null;
  email: string | null;
}

export interface TravelDetails {
  destination: string | null;
  departureCity: string | null;
  travelDate: string | null;
  travellers: number | null;
  budget: string | null;
  duration: string | null;
  tripType: string | null;
  specialRequirements: string | null;
}

export interface QualificationDetails {
  leadScore: number; // 0 to 100
  confidence: 'Low' | 'Medium' | 'High';
  reason: string;
  summary: string;
  isQualified: boolean;
  status: 'Exploring' | 'Engaged' | 'Qualified Lead' | 'Hot Lead';
}

export interface Lead {
  conversationId: string;
  customer: CustomerDetails;
  travel: TravelDetails;
  qualification: QualificationDetails;
  createdAt: string;
  updatedAt: string;
  transcript?: Array<{ role: string; content: string }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'data';
  content: string;
  createdAt?: Date;
}

export interface PresetScenario {
  id: string;
  title: string;
  description: string;
  badge: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
}
