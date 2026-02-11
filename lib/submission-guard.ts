import { createHash } from "crypto";
import type { BenchmarkModerationStatus } from "@prisma/client";

type SubmissionRiskInput = {
  tokPerS: number;
  promptTok: number;
  genTok: number;
  context: number;
  notes?: string;
};

export type SubmissionModeration = {
  moderationStatus: BenchmarkModerationStatus;
  isFlagged: boolean;
  flagReason?: string;
  sanitizedNotes?: string;
};

const SPAM_PATTERNS = [
  /https?:\/\//i,
  /www\./i,
  /telegram/i,
  /whatsapp/i,
  /discord\.gg/i,
  /airdrop/i,
  /guaranteed profit/i,
  /buy now/i,
  /dm me/i
];

function cleanText(value: string) {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeNotes(notes?: string) {
  if (!notes) {
    return undefined;
  }

  const cleaned = cleanText(notes);
  if (!cleaned) {
    return undefined;
  }

  return cleaned.slice(0, 1000);
}

function pickRiskReason(input: SubmissionRiskInput, sanitizedNotes?: string) {
  if (input.tokPerS > 1500) {
    return "outlier-throughput";
  }

  if (input.context > 262144) {
    return "outlier-context";
  }

  if (input.promptTok > input.context * 2 || input.genTok > input.context * 2) {
    return "token-count-mismatch";
  }

  if (sanitizedNotes && SPAM_PATTERNS.some((pattern) => pattern.test(sanitizedNotes))) {
    return "spam-like-notes";
  }

  if (sanitizedNotes && sanitizedNotes.length > 600) {
    return "oversized-notes";
  }

  return undefined;
}

export function evaluateSubmissionModeration(input: SubmissionRiskInput): SubmissionModeration {
  const sanitizedNotes = sanitizeNotes(input.notes);
  const reason = pickRiskReason(input, sanitizedNotes);

  if (!reason) {
    return {
      moderationStatus: "PUBLISHED",
      isFlagged: false,
      sanitizedNotes
    };
  }

  return {
    moderationStatus: "PENDING",
    isFlagged: true,
    flagReason: reason,
    sanitizedNotes
  };
}

function firstHeaderValue(raw: string | null) {
  if (!raw) {
    return "";
  }

  const first = raw.split(",")[0];
  return first?.trim() ?? "";
}

export function getClientIp(request: Request) {
  const forwarded = firstHeaderValue(request.headers.get("x-forwarded-for"));
  if (forwarded) {
    return forwarded;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) {
    return cfIp;
  }

  return "unknown";
}

export function hashClientIdentity(input: { ip: string; userAgent: string }) {
  const salt = process.env.SUBMISSION_HASH_SALT ?? "qai88-dev-salt";
  return createHash("sha256")
    .update(`${salt}:${input.ip}:${input.userAgent}`)
    .digest("hex")
    .slice(0, 32);
}

export function isCrossSitePost(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) {
    return false;
  }

  try {
    const originHost = new URL(origin).host;
    return originHost !== host;
  } catch {
    return true;
  }
}
