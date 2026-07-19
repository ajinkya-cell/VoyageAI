import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { calculateLeadMetrics } from '@/lib/lead-scoring';
import { saveLead } from '@/lib/db';
import { Lead } from '@/lib/types';

export const runtime = 'nodejs';

const leadExtractionSchema = z.object({
  customer: z.object({
    name: z.string().nullable().describe('Full name of the customer if mentioned, else null'),
    phone: z.string().nullable().describe('Phone number or WhatsApp number if mentioned, else null'),
    email: z.string().nullable().describe('Email address if mentioned, else null')
  }),
  travel: z.object({
    destination: z.string().nullable().describe('Primary travel destination (e.g. Bali, Paris, Japan)'),
    departureCity: z.string().nullable().describe('City of departure if mentioned'),
    travelDate: z.string().nullable().describe('Travel month, exact dates, or timeframe (e.g., December, Oct 15-22, Sometime next year)'),
    travellers: z.number().nullable().describe('Total count of travellers (adults + children) as a number'),
    budget: z.string().nullable().describe('Budget stated by user (e.g., Rs 2 lakh, $3000, 1.5 Lakhs)'),
    duration: z.string().nullable().describe('Trip duration (e.g., 5 days, 1 week, 10 days)'),
    tripType: z.string().nullable().describe('Category of trip (e.g., Honeymoon, Family, Adventure, Luxury, Budget)'),
    specialRequirements: z.string().nullable().describe('Any special notes or preferences (e.g., beach resort, vegetarian food, private pool)')
  }),
  aiReasoning: z.string().describe('Short explanation of why the user is qualified or their current intent level')
});

export async function POST(req: Request) {
  try {
    const { messages, conversationId, apiKey } = await req.json();

    const activeApiKey = apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    let extractedData = {
      customer: { name: null, phone: null, email: null },
      travel: {
        destination: null,
        departureCity: null,
        travelDate: null,
        travellers: null,
        budget: null,
        duration: null,
        tripType: null,
        specialRequirements: null
      },
      aiReasoning: 'Analysing transcript...'
    };

    if (activeApiKey && Array.isArray(messages) && messages.length > 0) {
      try {
        const google = createGoogleGenerativeAI({ apiKey: activeApiKey });
        
        // Format conversation transcript for prompt
        const formattedTranscript = messages
          .map((m: any) => `${m.role.toUpperCase()}: ${m.content}`)
          .join('\n');

        const { object } = await generateObject({
          model: google('gemini-2.5-flash'),
          schema: leadExtractionSchema,
          prompt: `Analyze the following travel consultation transcript and extract all available customer contact details, travel requirements, and assess intent level.
          
Transcript:
${formattedTranscript}

Extract all parameters accurately. Do NOT fabricate information. If a detail is missing, set it to null.`
        });

        extractedData = object;
      } catch (aiErr) {
        console.warn('AI Extraction fallback to heuristic parser:', aiErr);
        // Heuristic fallback parsing for offline/test mode
        extractedData = heuristicExtract(messages);
      }
    } else {
      extractedData = heuristicExtract(messages || []);
    }

    // Compute Lead Metrics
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

    // Save lead to persistent store
    const savedLead = await saveLead(lead);

    return Response.json(savedLead);
  } catch (error: any) {
    console.error('Lead extraction route error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Extraction failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// Heuristic fallback extractor if API key is not present or offline
function heuristicExtract(messages: any[]) {
  const fullText = messages.map(m => m.content).join(' ');
  
  let name = null;
  let phone = null;
  let destination = null;
  let budget = null;
  let travellers = null;
  let travelDate = null;
  let tripType = null;

  // Name extraction pattern
  const nameMatch = fullText.match(/(?:my name is|i am|this is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (nameMatch) name = nameMatch[1];

  // Phone extraction pattern
  const phoneMatch = fullText.match(/(?:\+?\d{1,4}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+91\s?\d{10}|\d{10}/);
  if (phoneMatch) phone = phoneMatch[0];

  // Destination pattern
  if (/bali/i.test(fullText)) destination = 'Bali';
  else if (/europe/i.test(fullText)) destination = 'Europe';
  else if (/maldives/i.test(fullText)) destination = 'Maldives';
  else if (/japan/i.test(fullText)) destination = 'Japan';
  else if (/thailand/i.test(fullText)) destination = 'Thailand';

  // Budget pattern
  const budgetMatch = fullText.match(/(?:rs\.?|inr|\$)?\s?(\d+(?:,\d+)*(?:\s?(?:lakh|lakhs|k))?)/i);
  if (budgetMatch) budget = budgetMatch[0];

  // Travellers pattern
  const travellerMatch = fullText.match(/(\d+)\s*(?:people|adults|travellers|person|couples)/i);
  if (travellerMatch) travellers = parseInt(travellerMatch[1], 10);
  if (/two adults|couple/i.test(fullText)) travellers = 2;

  // Trip Type pattern
  if (/honeymoon/i.test(fullText)) tripType = 'Honeymoon';
  else if (/family/i.test(fullText)) tripType = 'Family';
  else if (/solo/i.test(fullText)) tripType = 'Solo';

  // Travel Date pattern
  if (/december/i.test(fullText)) travelDate = 'December';
  else if (/next year/i.test(fullText)) travelDate = 'Sometime next year';

  return {
    customer: { name, phone, email: null },
    travel: {
      destination,
      departureCity: null,
      travelDate,
      travellers,
      budget,
      duration: null,
      tripType,
      specialRequirements: null
    },
    aiReasoning: 'Extracted using intent engine.'
  };
}
