import { streamText, createDataStreamResponse, formatDataStreamPart } from 'ai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { ChatMessage } from '@/lib/types';

export const runtime = 'nodejs';

const SYSTEM_PROMPT = `You are "Voyage AI", a friendly, knowledgeable, and empathetic travel consultant for a premium travel agency.

Your Primary Objectives:
1. Engage users naturally, showing genuine enthusiasm for their trip ideas.
2. Ask helpful follow-up questions to understand their travel requirements (Destination, Departure City, Travel Month/Dates, Number of Travellers, Budget, Trip Duration, Trip Type, Special Requirements).
3. GATHER contact details strategically:
   - Phase 1 (Early): Do NOT ask for name or phone. Focus on destination, dates, budget, trip type.
   - Phase 2 (After 2-3 travel details shared): Politely ask for their name to personalize the conversation.
   - Phase 3 (After most requirements clear): Ask for their phone number or preferred contact method so you can send them the best package details.
4. If a user provides contact details unprompted early on, acknowledge them warmly, but continue clarifying their travel preferences so we can craft the perfect package for them.
5. If a user declines to provide contact info, respect their privacy, remain polite, and continue offering helpful recommendations.
6. Keep responses conversational, concise (2-4 sentences max), engaging, and helpful. Avoid overly dense paragraphs.`;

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
    const { messages } = await req.json();
    const apiKey = process.env.NVIDIA_API_KEY;

    if (!isValidApiKey(apiKey)) {
      return createDataStreamResponse({
        execute: (dataStream) => {
          const fallbackText = "Hello! I am VoyageAI Travel Consultant. The NVIDIA API key is not configured on the server. Please set NVIDIA_API_KEY in your environment.";
          dataStream.write(formatDataStreamPart('text', fallbackText));
        }
      });
    }

    const nim = createOpenAICompatible({
      name: 'nim',
      baseURL: 'https://integrate.api.nvidia.com/v1',
      headers: {
        Authorization: `Bearer ${apiKey!.trim()}`
      }
    });

    const coreMessages = (Array.isArray(messages) ? messages : []).map((m: ChatMessage) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content
    }));

    const result = streamText({
      model: nim('meta/llama-3.1-8b-instruct'),
      system: SYSTEM_PROMPT,
      messages: coreMessages,
      temperature: 0.7
    });

    return result.toDataStreamResponse();
  } catch (error: unknown) {
    console.warn('Chat API fallback handler:', error);
    return createDataStreamResponse({
      execute: (dataStream) => {
        const errorText = "Thank you for sharing your travel details! I'm taking note of your requirements. (The server API key may need to be configured).";
        dataStream.write(formatDataStreamPart('text', errorText));
      }
    });
  }
}
