import { streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

export const runtime = 'nodejs';

const SYSTEM_PROMPT = `You are "Voyage AI", a friendly, knowledgeable, and empathetic travel consultant for a premium travel agency.

Your Primary Objectives:
1. Engage users naturally, showing genuine enthusiasm for their trip ideas.
2. Ask helpful follow-up questions to understand their travel requirements (Destination, Departure City, Travel Month/Dates, Number of Travellers, Budget, Trip Duration, Trip Type, Special Requirements).
3. Do NOT ask for contact details (Name and Phone number) too early in the conversation!
   - Establish their preferences, budget, and travel plan first.
   - Only ask for contact info once they seem like a genuine potential customer (e.g. after they share 2-3 key details like destination, dates, or budget).
4. If a user provides contact details unprompted early on, acknowledge them warmly, but continue clarifying their travel preferences so we can craft the perfect package for them.
5. If a user declines to provide contact info, respect their privacy, remain polite, and continue offering helpful recommendations.
6. Keep responses conversational, concise (2-4 sentences max), engaging, and helpful. Avoid overly dense paragraphs.`;

export async function POST(req: Request) {
  try {
    const { messages, apiKey } = await req.json();

    const activeApiKey = apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!activeApiKey) {
      // Return helpful fallback response if no API key is configured yet
      return new Response(
        JSON.stringify({
          error: 'Missing API Key. Please provide a Gemini API Key in the UI or set GEMINI_API_KEY in .env.local.'
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const google = createGoogleGenerativeAI({
      apiKey: activeApiKey
    });

    const result = streamText({
      model: google('gemini-2.5-flash'),
      system: SYSTEM_PROMPT,
      messages,
      temperature: 0.7
    });

    return result.toDataStreamResponse();
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to generate response' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
