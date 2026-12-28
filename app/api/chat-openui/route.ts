import {
  streamText,
  convertToModelMessages,
  wrapLanguageModel,
  type LanguageModelMiddleware,
  type UIMessage,
} from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { generateSystemPrompt, type LibrarySpec } from '@openuidev/lang-core';
import librarySpec from '../../../lib/openui.spec.json';
import { systemPrompt as resumeContext } from '../../../lib/resumeContext';
import { postOnlyMethodNotAllowed } from '../../../lib/method-not-allowed';

export const runtime = 'nodejs';
export const maxDuration = 30;

/**
 * Generative-UI chat endpoint.
 *
 * Runs BESIDE /api/chat, not instead of it. /api/chat keeps serving the
 * existing text chatbot; this route is the OpenUI surface.
 *
 * It uses the SAME providers as /api/chat (Groq, then OpenRouter) rather than
 * OpenUI Gateway. Gateway's free models still consume an API call from a plan,
 * so an unfunded account is rejected even on a free model. The keys already
 * configured for the chatbot work today, so this reuses them.
 *
 * Trade-off versus Gateway, stated plainly: Gateway corrects malformed OpenUI
 * Lang while streaming. Calling the provider directly does not, so a broken
 * program renders partially instead of being repaired. The renderer drops only
 * the piece it cannot parse and renders the rest.
 */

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

type ChatProvider = {
  id: 'groq' | 'openrouter';
  baseURL: string;
  apiKey: string;
  models: readonly string[];
  quotaScope: 'account' | 'model';
  extraHeaders?: Record<string, string>;
};

// Same model lists and ordering as /api/chat. Groq meters per model, so a 429
// on one leaves the others usable; OpenRouter meters per account, so a 429
// there means stop probing.
const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'allam-2-7b',
] as const;

const OPENROUTER_MODELS = [
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
] as const;

function resolveProvider(): ChatProvider | null {
  if (process.env.GROQ_API_KEY) {
    return {
      id: 'groq',
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey: process.env.GROQ_API_KEY,
      models: GROQ_MODELS,
      quotaScope: 'model',
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      id: 'openrouter',
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
      models: OPENROUTER_MODELS,
      quotaScope: 'account',
      extraHeaders: {
        'HTTP-Referer': 'https://www.yuniorbatista.com',
        'X-Title': 'Yunior Batista Portfolio',
      },
    };
  }
  return null;
}

type ModelSelection =
  | { ok: true; model: string }
  | { ok: false; reason: 'rate_limited' | 'unavailable' };

const MODEL_CACHE_TTL_MS = 10 * 60_000;
let modelCache: {
  providerId: ChatProvider['id'];
  model: string;
  ts: number;
} | null = null;

/**
 * Picks the first model that answers. OpenUI Lang is a structured output, so
 * the strongest model in the list is preferred: the small backstop models are
 * far more likely to emit a malformed program.
 */
async function selectModel(provider: ChatProvider): Promise<ModelSelection> {
  if (
    modelCache &&
    modelCache.providerId === provider.id &&
    Date.now() - modelCache.ts < MODEL_CACHE_TTL_MS
  ) {
    return { ok: true, model: modelCache.model };
  }

  let sawRateLimit = false;

  for (const candidate of provider.models) {
    try {
      const probe = await fetch(`${provider.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json',
          ...provider.extraHeaders,
        },
        body: JSON.stringify({
          model: candidate,
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 1,
          stream: false,
        }),
        signal: AbortSignal.timeout(4_000),
      });

      if (probe.ok) {
        modelCache = {
          providerId: provider.id,
          model: candidate,
          ts: Date.now(),
        };
        return { ok: true, model: candidate };
      }

      const body = await probe.text();

      if (probe.status === 429 || probe.status === 413) {
        sawRateLimit = true;
        if (provider.quotaScope === 'account') break;
        continue;
      }

      const isRetriable =
        probe.status === 404 ||
        probe.status === 400 ||
        /unavailable for free|No endpoints|not a valid model/i.test(body);
      if (!isRetriable) break;
    } catch {
      // Probe failed (timeout or network); try the next candidate.
    }
  }

  return { ok: false, reason: sawRateLimit ? 'rate_limited' : 'unavailable' };
}

/**
 * Strips inline chain-of-thought from the text stream.
 *
 * This matters more here than in /api/chat: OpenUI Lang is line-oriented, so a
 * model that emits "Let me think..." before its program produces a program that
 * fails to parse. The free models do this often.
 */
function stripInlineThinking(): LanguageModelMiddleware {
  const THINK_START_MARKERS = [
    ' thinking',
    '<thinking>',
    "Here's a thinking process",
    'Here is a thinking process',
    'My thinking process:',
    'Thinking process:',
    'Let me analyze',
    'Let me think',
    'Let me check',
  ] as const;
  const THINK_END_TAGS = ['</think>', '</thinking>'] as const;

  return {
    specificationVersion: 'v4',
    wrapStream: async ({ doStream }) => {
      const { stream, ...rest } = await doStream();
      let suppress = false;
      let buffer = '';
      const markerMax = Math.max(...THINK_START_MARKERS.map((m) => m.length));
      const endTagMax = Math.max(...THINK_END_TAGS.map((t) => t.length));

      return {
        stream: stream.pipeThrough(
          new TransformStream({
            transform: (chunk, controller) => {
              if (chunk.type !== 'text-delta') {
                // The text lifecycle has to be rewritten along with the deltas.
                // Forwarding the model's own text-start (a different part id)
                // while emitting deltas under our id makes the AI SDK reject
                // every delta, which surfaces as an error event per chunk.
                if (chunk.type === 'text-start' || chunk.type === 'text-end') {
                  if (chunk.type === 'text-start' && !suppress) {
                    controller.enqueue({
                      type: 'text-start',
                      id: 'openui-text',
                    });
                  }
                  if (chunk.type === 'text-end' && !suppress) {
                    const tail = buffer;
                    buffer = '';
                    if (tail.length > 0) {
                      controller.enqueue({
                        type: 'text-delta',
                        id: 'openui-text',
                        delta: tail,
                      });
                    }
                    controller.enqueue({ type: 'text-end', id: 'openui-text' });
                  }
                  return;
                }
                controller.enqueue(chunk);
                return;
              }
              buffer += chunk.delta;
              while (buffer.length > 0) {
                if (suppress) {
                  const endIdx = THINK_END_TAGS.map((tag) =>
                    buffer.indexOf(tag)
                  ).reduce(
                    (best, idx) =>
                      best === -1 || (idx !== -1 && idx < best) ? idx : best,
                    -1
                  );
                  if (endIdx !== -1) {
                    const tagLen = THINK_END_TAGS.reduce(
                      (min, tag) =>
                        buffer.startsWith(tag, endIdx) && tag.length < min
                          ? tag.length
                          : min,
                      Number.POSITIVE_INFINITY
                    );
                    buffer = buffer.slice(endIdx + tagLen);
                    suppress = false;
                    continue;
                  }
                  const keep = endTagMax - 1;
                  if (buffer.length > keep) {
                    buffer = buffer.slice(buffer.length - keep);
                  }
                  return;
                }
                const lower = buffer.toLowerCase();
                let matched: string | undefined;
                for (const marker of THINK_START_MARKERS) {
                  if (lower.includes(marker.toLowerCase())) {
                    matched = marker;
                    break;
                  }
                }
                if (matched !== undefined) {
                  const idx = lower.indexOf(matched.toLowerCase());
                  if (idx > 0) {
                    controller.enqueue({
                      type: 'text-delta',
                      id: 'openui-text',
                      delta: buffer.slice(0, idx),
                    });
                  }
                  buffer = buffer.slice(idx + matched.length);
                  suppress = true;
                  continue;
                }
                const safeLen = Math.max(0, buffer.length - markerMax + 1);
                if (safeLen > 0) {
                  controller.enqueue({
                    type: 'text-delta',
                    id: 'openui-text',
                    delta: buffer.slice(0, safeLen),
                  });
                  buffer = buffer.slice(safeLen);
                }
                return;
              }
            },
            flush: (controller) => {
              if (!suppress && buffer.length > 0) {
                controller.enqueue({
                  type: 'text-delta',
                  id: 'openui-text',
                  delta: buffer,
                });
                buffer = '';
              }
            },
          })
        ),
        ...rest,
      };
    },
  };
}

/**
 * The resume context in lib/resumeContext.ts is written for a prose bot: it
 * demands one-sentence answers with only the requested field. Those rules
 * contradict OpenUI Lang, which needs structured programs. Rather than edit
 * that file (it still serves /api/chat), the conflicting directives are
 * stripped here and the facts are kept.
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
    'Do not explain your reasoning. Do not write any text before the program.',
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

export const GET = postOnlyMethodNotAllowed;
export const HEAD = postOnlyMethodNotAllowed;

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

    const provider = resolveProvider();
    if (!provider) {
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

    const client = createOpenAI({
      baseURL: provider.baseURL,
      apiKey: provider.apiKey,
      headers: provider.extraHeaders,
    });

    const modelMessages = await convertToModelMessages(messages);

    // Only the current turn is sent. Prior assistant turns are OpenUI Lang
    // here, and replaying them invites the model to copy an earlier program
    // verbatim instead of answering.
    const lastUserIndex = modelMessages.findLastIndex((m) => m.role === 'user');
    const currentTurn =
      lastUserIndex >= 0 ? modelMessages.slice(lastUserIndex) : modelMessages;
    const trimmedMessages = currentTurn.filter((m) => m.role !== 'assistant');

    const selection = await selectModel(provider);
    if (!selection.ok) {
      const isQuota = selection.reason === 'rate_limited';
      return new Response(
        JSON.stringify({
          error: isQuota
            ? 'Chat is at its daily capacity. Please try again tomorrow or email yuniorbatista1113@gmail.com'
            : 'All chat models temporarily unavailable. Please email yuniorbatista1113@gmail.com',
        }),
        {
          status: isQuota ? 429 : 503,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const result = streamText({
      // .chat() targets Chat Completions; the callable provider form would use
      // the Responses API, which these providers do not serve.
      model: wrapLanguageModel({
        model: client.chat(selection.model),
        middleware: stripInlineThinking(),
      }),
      system: generateSystemPrompt({
        library: librarySpec as LibrarySpec,
        promptOptions: { preamble: buildInstructions() },
      }),
      messages: trimmedMessages,
      temperature: 0.2,
      maxOutputTokens: 900,
      maxRetries: 0,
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
        console.error(`OpenUI stream error [${selection.model}]:`, error);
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
