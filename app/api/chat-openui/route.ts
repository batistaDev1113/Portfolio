import { streamText, convertToModelMessages, type UIMessage } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { generateSystemPrompt, type LibrarySpec } from '@openuidev/lang-core';
import librarySpec from '../../../lib/openui.spec.json';
import { systemPrompt as resumeContext } from '../../../lib/resumeContext';

export const runtime = 'nodejs';
export const maxDuration = 30;

/**
 * Generative-UI chat endpoint.
 *
 * This runs BESIDE /api/chat, not instead of it. /api/chat keeps serving the
 * existing text chatbot; this route is the OpenUI surface. Nothing here
 * changes the working bot, so the two can be compared before either is
 * retired.
 *
 * The model streams OpenUI Lang rather than prose, and the browser renders it
 * with the same library in lib/openui.tsx. Gateway validates the language
 * against the library spec in flight, which is why this route does not need
 * the parse-and-retry correction loop that /api/chat carries.
 */

// Same best-effort per-instance limiter as /api/chat. Gateway bills per token,
// so an unbounded endpoint is a cost risk even though it is not a quota risk.
const MINUTE_WINDOW_MS = 60_000;
const MAX_PER_MINUTE = 6;
const DAY_WINDOW_MS = 24 * 60 * 60_000;
const MAX_PER_DAY = 30;

type Bucket = {
  minuteCount: number;
  minuteTs: number;
  dayCount: number;
  dayTs: number;
};
const rateMap = new Map<string, Bucket>();

function checkRateLimit(ip: string): 'ok' | 'minute' | 'day' {
  const now = Date.now();
  if (rateMap.size > 5_000) {
    for (const [key, bucket] of rateMap) {
      if (now - bucket.dayTs > DAY_WINDOW_MS) rateMap.delete(key);
    }
  }
  const bucket = rateMap.get(ip);
  if (!bucket) {
    rateMap.set(ip, { minuteCount: 1, minuteTs: now, dayCount: 1, dayTs: now });
    return 'ok';
  }
  if (now - bucket.minuteTs > MINUTE_WINDOW_MS) {
    bucket.minuteCount = 1;
    bucket.minuteTs = now;
  } else {
    bucket.minuteCount += 1;
  }
  if (now - bucket.dayTs > DAY_WINDOW_MS) {
    bucket.dayCount = 1;
    bucket.dayTs = now;
  } else {
    bucket.dayCount += 1;
  }
  if (bucket.dayCount > MAX_PER_DAY) return 'day';
  if (bucket.minuteCount > MAX_PER_MINUTE) return 'minute';
  return 'ok';
}

/**
 * The resume context in lib/resumeContext.ts is written for a prose bot: it
 * demands one-sentence answers with only the requested field. Those rules
 * directly contradict OpenUI Lang, which needs structured programs. Rather
 * than edit that file (it still serves /api/chat), the conflicting directives
 * are stripped here and the facts are kept.
 */
function buildInstructions(): string {
  const proseOnly = [
    /give 1 sentence with ONLY the requested field/gi,
    /Answer ONLY the current user question/gi,
    /Output ONLY the final answer/gi,
  ];
  let facts = resumeContext;
  for (const pattern of proseOnly) {
    facts = facts.replace(pattern, '');
  }
  return [
    facts,
    '',
    'You are answering inside a generative UI surface, not a plain chat.',
    'Reply with an OpenUI Lang program rooted at Answer(...), never with prose or Markdown.',
    'Choose the smallest set of blocks that answers the question:',
    '- A direct factual question: one Paragraph.',
    '- A question about a technology: SkillCard, plus Paragraph if nuance is needed.',
    '- A question about a project: ProjectCard.',
    '- A question about employment or seniority: ExperienceItem.',
    '- A question that is really a number: Metric.',
    '- A question the resume cannot answer: Callout with tone "warning".',
    'Keep every string short enough to read in a narrow panel.',
  ].join('\n');
}

export async function POST(req: Request) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const verdict = checkRateLimit(ip);
    if (verdict !== 'ok') {
      return new Response(
        JSON.stringify({
          error:
            verdict === 'day'
              ? 'You have reached the chat limit for today. Please email yuniorbatista1113@gmail.com'
              : 'Too many requests. Please try again in a minute.',
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = process.env.THESYS_API_KEY;
    if (!apiKey) {
      // Deliberately explicit: this route is inert until the key exists, and a
      // silent 500 would look like a bug in the renderer.
      return new Response(
        JSON.stringify({ error: 'Generative UI is not configured' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { messages }: { messages: UIMessage[] } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Missing messages' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const last = messages[messages.length - 1];
    const lastText = last.parts
      ?.filter((p) => p.type === 'text')
      .map((p) => (p as { text: string }).text)
      .join(' ')
      .trim();
    if (!lastText || lastText.length > 500) {
      return new Response(JSON.stringify({ error: 'Invalid message length' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const gateway = createOpenAI({
      apiKey,
      baseURL: 'https://api.thesys.dev/v1/embed',
    });

    // Configurable so switching models never needs a code change. Free models
    // are listed at https://www.openui.com/cloud/gateway/models; they cost no
    // tokens but still consume an API call from the plan, so an account with no
    // credits or plan is rejected even on a free model.
    const modelId = process.env.OPENUI_MODEL || 'google/gemini-4-neon';

    const modelMessages = await convertToModelMessages(messages);

    // Only the current turn is sent, matching /api/chat's cross-talk defense:
    // prior assistant turns are OpenUI Lang here, and replaying them invites
    // the model to copy an earlier program verbatim instead of answering.
    const lastUserIndex = modelMessages.findLastIndex((m) => m.role === 'user');
    const currentTurn =
      lastUserIndex >= 0 ? modelMessages.slice(lastUserIndex) : modelMessages;

    const result = streamText({
      // .chat() targets the Chat Completions API; the callable provider form
      // would use the Responses API, which Gateway does not serve here.
      model: gateway.chat(modelId),
      system: generateSystemPrompt({
        cloud: true,
        library: librarySpec as LibrarySpec,
        instructions: buildInstructions(),
      }),
      messages: currentTurn,
      temperature: 0.2,
      maxOutputTokens: 900,
      maxRetries: 1,
      timeout: {
        totalMs: 25_000,
        firstChunkMs: 12_000,
        chunkMs: 8_000,
      },
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        // Provider errors can carry upstream URLs and quota detail; keep them
        // server-side and hand the client a stable message.
        console.error('OpenUI stream error:', error);

        // A billing failure is a configuration problem, not a transient fault.
        // Saying so beats "try again" when retrying can never work.
        const text = String(error);
        if (
          text.includes('insufficient_balance') ||
          text.includes('needs credits') ||
          text.includes('BYOK')
        ) {
          return 'Generative UI needs Gateway credits or a BYOK provider key. Add one at console.thesys.dev/billing.';
        }
        return 'The generative UI stream failed. Please try again.';
      },
    });
  } catch (error) {
    console.error('OpenUI chat error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to process chat request' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
