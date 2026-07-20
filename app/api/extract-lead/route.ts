import { generateObject } from 'ai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { z } from 'zod';
import { calculateLeadMetrics, formatDateString, formatBudgetCurrency } from '@/lib/lead-scoring';
import { saveLead } from '@/lib/db';
import { Lead, CustomerDetails, TravelDetails, ChatMessage } from '@/lib/types';

export const runtime = 'nodejs';

const leadExtractionSchema = z.object({
  customer: z.object({
    name: z.string().nullable().describe('Full name of the customer if explicitly mentioned. Use "unspecified" if not yet mentioned. Use null only if user explicitly refuses to share.'),
    phone: z.string().nullable().describe('Phone number or WhatsApp number if mentioned (e.g. 4040404040, +91 9999999999). Use "unspecified" if not yet mentioned.'),
    email: z.string().nullable().describe('Email address if mentioned. Use "unspecified" if not yet mentioned.')
  }),
  travel: z.object({
    destination: z.string().nullable().describe('Primary travel destination the user mentioned (e.g. Delhi, Bali, Paris). Use "unspecified" if not yet mentioned.'),
    departureCity: z.string().nullable().describe('City of departure if mentioned (e.g., Indore, Mumbai). Use "unspecified" if not yet mentioned.'),
    travelDate: z.string().nullable().describe('Travel month, exact dates, or timeframe (e.g., "end of this month", "26 June", "December"). Use "unspecified" if not yet mentioned.'),
    travellers: z.number().nullable().describe('Total count of travellers INCLUDING the user. Calculate from phrases like "with 3 friends" = 4, "me and 2 friends" = 3, "with my friend" = 2. Use null if not yet mentioned.'),
    budget: z.string().nullable().describe('Budget stated by user (e.g., "2000", "20,000", "2 lakh"). Use "unspecified" if not yet mentioned.'),
    duration: z.string().nullable().describe('Trip duration (e.g., 5 days, 1 week, 10 days). Use "unspecified" if not yet mentioned.'),
    tripType: z.string().nullable().describe('Category of trip INFERRED from user context. Key signals: "bored"/"need a break"/"depressed"/"stressed" → "Leisure", "alone"/"solo"/"by myself" → "Solo", "honeymoon"/"wife"/"husband"/"partner" → "Couple", "family"/"kids"/"children" → "Family", "adventure"/"trekking"/"trek" → "Adventure". Use "unspecified" if no clear signal.'),
    specialRequirements: z.string().nullable().describe('Any special notes or preferences. Use "unspecified" if none mentioned.')
  }),
  aiReasoning: z.string().describe('Short explanation of why the user is qualified or their current intent level')
});

interface ExtractedLeadData {
  customer: CustomerDetails;
  travel: TravelDetails;
  aiReasoning: string;
}

function isValidApiKey(key?: string): boolean {
  if (!key) return false;
  const trimmed = key.trim();
  return (
    trimmed.length > 15 &&
    !trimmed.includes('your_nvidia_api_key_here') &&
    !trimmed.includes('your_supabase')
  );
}

export async function POST(req: Request) {
  try {
    const { messages, conversationId } = await req.json();
    const apiKey = process.env.NVIDIA_API_KEY;

    let extractedData: ExtractedLeadData = {
      customer: { name: 'unspecified', phone: 'unspecified', email: 'unspecified' },
      travel: {
        destination: 'unspecified',
        departureCity: 'unspecified',
        travelDate: 'unspecified',
        travellers: null,
        budget: 'unspecified',
        duration: 'unspecified',
        tripType: 'unspecified',
        specialRequirements: 'unspecified'
      },
      aiReasoning: 'Analysing transcript...'
    };

    if (isValidApiKey(apiKey) && Array.isArray(messages) && messages.length > 0) {
      try {
        const nim = createOpenAICompatible({
          name: 'nim',
          baseURL: 'https://integrate.api.nvidia.com/v1',
          headers: {
            Authorization: `Bearer ${apiKey!.trim()}`
          }
        });

        const formattedTranscript = (messages as ChatMessage[])
          .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
          .join('\n');

        const { object } = await generateObject({
          model: nim('meta/llama-3.1-8b-instruct'),
          schema: leadExtractionSchema,
          prompt: `Analyze the following travel consultation transcript and extract customer contact details and travel requirements.

Transcript:
${formattedTranscript}

CRITICAL EXTRACTION RULES:

1. ONLY extract information that the USER has explicitly mentioned. Do NOT infer or fabricate values from assistant responses.

2. For any string field the user has NOT mentioned yet, use the exact string "unspecified" (NOT null, NOT empty string).

3. For travellers count, calculate the TOTAL number of people INCLUDING the user. Examples:
   - "with 3 friends" / "3 of my friends" → 4 (user + 3 friends)
   - "with my friend" / "me and a friend" → 2
   - "going with 4 friends" → 5
   - "alone" / "solo" / "by myself" → 1
   - "with my family" / "with my parents" → use null (too vague for a number)
   Use null if the user hasn't mentioned the number of people at all.

4. INFER tripType from USER context clues:
   - "bored" / "need a break" / "depressed" / "stressed" / "tired" → "Leisure"
   - "alone" / "solo" / "by myself" / "just me" → "Solo"
   - "honeymoon" / "wife" / "husband" / "partner" / "girlfriend" / "boyfriend" / "couple" → "Couple"
   - "family" / "kids" / "children" / "parents" → "Family"
   - "adventure" / "trekking" / "backpacking" / "trek" / "hiking" → "Adventure"
   - "business" / "work trip" / "conference" → "Business"

5. For travelDate, preserve natural language like "end of this month", "next week", "December" — the formatting will be handled later.

6. Format budget exactly as the user stated it (e.g., "2000", "20,000 rupees", "2 lakh", "50k"). Do NOT add ₹ symbol yourself.

7. Detect URGENCY in the user's language. If the user indicates the trip is important/necessary (e.g., "important", "must go", "have to go", "essential", "family function", "obligation", "need to attend"), include this signal in the aiReasoning field like: "User indicated trip is important/necessary [URGENT]".`

        });

        extractedData = object;
      } catch (aiErr) {
        console.warn('AI Extraction fallback to heuristic parser:', aiErr);
        extractedData = heuristicExtract(messages);
      }
    } else {
      extractedData = heuristicExtract(messages || []);
    }

    // Format fields
    extractedData.travel.travelDate = formatDateString(extractedData.travel.travelDate);
    extractedData.travel.budget = formatBudgetCurrency(extractedData.travel.budget);

    const qualification = calculateLeadMetrics(
      extractedData.customer,
      extractedData.travel,
      extractedData.aiReasoning
    );

    const lead: Lead = {
      conversationId: conversationId || `conv_${Date.now()}`,
      customer: extractedData.customer,
      travel: extractedData.travel,
      qualification,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      transcript: messages
    };

    const savedLead = await saveLead(lead);

    return Response.json(savedLead);
  } catch (error: unknown) {
    console.error('Lead extraction route error:', error);
    const fallbackLead = {
      conversationId: `conv_${Date.now()}`,
      customer: { name: 'unspecified', phone: 'unspecified', email: 'unspecified' },
      travel: { destination: 'unspecified', departureCity: 'unspecified', travelDate: 'unspecified', travellers: null, budget: 'unspecified', duration: 'unspecified', tripType: 'unspecified', specialRequirements: 'unspecified' },
      qualification: { leadScore: 10, confidence: 'Low' as const, reason: 'Initial inquiry', summary: 'Exploring travel options', isQualified: false, status: 'Exploring' as const },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    return Response.json(fallbackLead);
  }
}

function heuristicExtract(messages: ChatMessage[]): ExtractedLeadData {
  const fullText = messages.map(m => m.content).join(' ');
  
  let name: string | null = null;
  let phone: string | null = null;
  let destination: string | null = null;
  let departureCity: string | null = null;
  let budget: string | null = null;
  let travellers: number | null = null;
  let travelDate: string | null = null;
  let tripType: string | null = null;

  const nameMatch = fullText.match(/(?:my name is|name is|i am|this is)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i);
  if (nameMatch) {
    name = nameMatch[1].trim();
    name = name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  }

  const phoneMatch = fullText.match(/(?:\+?\d{1,4}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\b\d{10}\b|\+91\s?\d{10}/);
  if (phoneMatch) phone = phoneMatch[0].trim();

  if (/delhi/i.test(fullText)) destination = 'Delhi';
  else if (/bali/i.test(fullText)) destination = 'Bali';
  else if (/europe/i.test(fullText)) destination = 'Europe';
  else if (/maldives/i.test(fullText)) destination = 'Maldives';
  else if (/japan/i.test(fullText)) destination = 'Japan';
  else if (/thailand/i.test(fullText)) destination = 'Thailand';

  const depMatch = fullText.match(/(?:from|departing from|leaving from|in |at )\s+([a-zA-Z]+)/i);
  if (depMatch) departureCity = depMatch[1].charAt(0).toUpperCase() + depMatch[1].slice(1).toLowerCase();

  const budgetMatch = fullText.match(/(?:rs\.?|rupees|inr|\$)?\s?(\d+(?:,\d+)*(?:\s?(?:lakh|lakhs|k|thousand))?)/i);
  if (budgetMatch) budget = formatBudgetCurrency(budgetMatch[0]);

  const directCount = fullText.match(/(\d+)\s*(?:people|adults|travellers|person|couples|friends|buddies|guys)/i);
  const friendsCount = fullText.match(/(?:with|and|me\s*(?:and|with))\s*(\d+)\s*(?:of\s+my\s+)?(?:friends|buddies|guys)/i);
  if (friendsCount) {
    travellers = parseInt(friendsCount[1], 10) + 1;
  } else if (directCount) {
    travellers = parseInt(directCount[1], 10);
  }
  if (!travellers && /partner|couple|two adults/i.test(fullText)) travellers = 2;

  if (/honeymoon/i.test(fullText)) tripType = 'Honeymoon';
  else if (/family/i.test(fullText)) tripType = 'Family';
  else if (/partner|couple/i.test(fullText)) tripType = 'Couple Leisure';
  else if (/solo|alone|by myself|just me/i.test(fullText)) tripType = 'Solo';
  else if (/bored|need a break|depressed|stressed|tired|just want to/i.test(fullText)) tripType = 'Leisure';

  const dateMatch = fullText.match(/(\d{1,2})(?:st|nd|rd|th)?(?:\s+of\s+)?(january|february|march|april|may|june|july|august|september|october|november|december|this month|next month)/i);
  if (dateMatch) {
    travelDate = formatDateString(`${dateMatch[1]} ${dateMatch[2]}`);
  } else if (/end of this month|end of month/i.test(fullText)) {
    travelDate = formatDateString('end of this month');
  } else if (/december/i.test(fullText)) travelDate = formatDateString('December 2026');
  else if (/june/i.test(fullText)) travelDate = formatDateString('June 26');

  const isUrgent = /important|must go|have to go|essential|crucial|need to go|necessary|have to be there|must attend|urgent/i.test(fullText);
  const urgencyNote = isUrgent ? ' [URGENT: user indicated trip is important/necessary]' : '';

  return {
    customer: { name: name || 'unspecified', phone: phone || 'unspecified', email: 'unspecified' },
    travel: {
      destination: destination || 'unspecified',
      departureCity: departureCity || 'unspecified',
      travelDate: formatDateString(travelDate) || 'unspecified',
      travellers,
      budget: formatBudgetCurrency(budget) || 'unspecified',
      duration: 'unspecified',
      tripType: tripType || 'unspecified',
      specialRequirements: isUrgent ? 'URGENT: important trip' : 'unspecified'
    },
    aiReasoning: `Extracted using intent engine.${urgencyNote}`
  };
}
