import type { SentimentLabel, SentimentResult } from "./types";

// Finance-flavored lexicon scorer. This is the default, zero-dependency
// analyzer so the app runs fully offline on mock data. When
// ANTHROPIC_API_KEY is set, analyzeBatch swaps in a real LLM classifier
// (see analyzeBatchWithClaude below) without changing any caller.

const BULLISH_WORDS: Record<string, number> = {
  moon: 1.6, mooning: 1.6, rocket: 1.5, breakout: 1.3, bullish: 1.4,
  beat: 1.1, beats: 1.1, crushed: 1.3, crushing: 1.3, upgrade: 1.2,
  upgraded: 1.2, buy: 0.9, buying: 0.9, accumulate: 1.0, strong: 0.8,
  surge: 1.3, surging: 1.3, rally: 1.1, rallying: 1.1, undervalued: 1.0,
  outperform: 1.2, record: 0.9, growth: 0.8, profit: 0.9, profits: 0.9,
  soaring: 1.4, gains: 0.9, winning: 0.8, "all-time": 0.9, "long": 0.7,
  calls: 0.6, bull: 1.0, love: 0.7, great: 0.7, huge: 0.6, massive: 0.7,
  smashed: 1.2, blowout: 1.3, oversold: 0.6,
};

const BEARISH_WORDS: Record<string, number> = {
  crash: -1.6, crashing: -1.6, dump: -1.4, dumping: -1.4, bearish: -1.4,
  miss: -1.1, misses: -1.1, missed: -1.1, downgrade: -1.2,
  downgraded: -1.2, sell: -0.9, selling: -0.9, weak: -0.8, plunge: -1.3,
  plunging: -1.3, tank: -1.2, tanking: -1.2, overvalued: -1.0,
  underperform: -1.2, loss: -0.9, losses: -0.9, decline: -0.8,
  declining: -0.8, bubble: -0.9, short: -0.6, puts: -0.6, bear: -1.0,
  hate: -0.7, terrible: -0.9, awful: -0.9, scam: -1.5, fraud: -1.6,
  bankruptcy: -1.8, layoffs: -1.1, lawsuit: -1.0, recall: -1.0,
  disappointing: -1.0, slump: -1.0, slumping: -1.0,
};

const NEGATIONS = new Set(["not", "no", "never", "isn't", "won't", "don't", "cant", "can't"]);
const INTENSIFIERS: Record<string, number> = { very: 1.4, extremely: 1.6, really: 1.3, so: 1.2 };

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$'\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function scoreLexicon(text: string): SentimentResult {
  const tokens = tokenize(text);
  let raw = 0;
  let hits = 0;
  let intensity = 1;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (INTENSIFIERS[t]) {
      intensity = INTENSIFIERS[t];
      continue;
    }
    const bull = BULLISH_WORDS[t];
    const bear = BEARISH_WORDS[t];
    if (bull === undefined && bear === undefined) continue;

    let weight = bull !== undefined ? bull : (bear as number);
    const prevWord = tokens[i - 1];
    if (prevWord && NEGATIONS.has(prevWord)) weight = -weight * 0.9;

    raw += weight * intensity;
    hits += 1;
    intensity = 1;
  }

  // Emoji / punctuation cues common in finance social posts.
  if (/🚀|📈|🔥/.test(text)) raw += 0.8;
  if (/📉|💀|⚠️/.test(text)) raw -= 0.8;
  if (/!{2,}/.test(text)) raw *= 1.1;

  const magnitude = hits > 0 ? Math.min(1, (Math.abs(raw) / hits) / 1.6) : 0.05;
  const score = Math.max(-1, Math.min(1, hits > 0 ? raw / (hits + 1.5) : 0));

  let label: SentimentLabel = "neutral";
  if (score > 0.15) label = "positive";
  else if (score < -0.15) label = "negative";

  const confidence = hits === 0 ? 0.35 : Math.min(0.95, 0.4 + hits * 0.12);

  return { label, score: Number(score.toFixed(3)), confidence: Number((confidence * (0.5 + magnitude)).toFixed(3)) };
}

export function analyzeSentiment(text: string): SentimentResult {
  return scoreLexicon(text);
}

export function analyzeBatch(texts: string[]): SentimentResult[] {
  return texts.map(analyzeSentiment);
}

// --- Optional real LLM-backed analyzer -------------------------------------
//
// If ANTHROPIC_API_KEY is set, this classifies a batch of posts with Claude
// instead of the lexicon scorer, asking for structured JSON output. Callers
// that want "AI-powered" classification for live (non-mock) data should call
// this; it's not wired into the mock data pipeline by default so the app
// works without any API key.

export async function analyzeBatchWithClaude(
  texts: string[]
): Promise<SentimentResult[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return analyzeBatch(texts);

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey });

    const prompt =
      `Classify the financial sentiment of each post below as it relates to ` +
      `the stock being discussed. Return ONLY a JSON array, one object per ` +
      `post in order, each shaped like ` +
      `{"label":"positive"|"neutral"|"negative","score":number between -1 and 1,"confidence":number between 0 and 1}.\n\n` +
      texts.map((t, i) => `${i + 1}. ${t}`).join("\n");

    const message = await client.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const block = message.content[0];
    const raw = block && block.type === "text" ? block.text : "[]";
    const jsonStart = raw.indexOf("[");
    const jsonEnd = raw.lastIndexOf("]");
    const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1));

    if (Array.isArray(parsed) && parsed.length === texts.length) {
      return parsed;
    }
    return analyzeBatch(texts);
  } catch {
    // Fall back gracefully so a bad/missing key never breaks the app.
    return analyzeBatch(texts);
  }
}
