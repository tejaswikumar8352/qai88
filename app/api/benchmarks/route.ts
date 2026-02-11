import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createBenchmarkSubmission,
  hasRecentDuplicateSubmission,
  referencesExist
} from "@/lib/data";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  evaluateSubmissionModeration,
  getClientIp,
  hashClientIdentity,
  isCrossSitePost
} from "@/lib/submission-guard";

export const runtime = "nodejs";

const formSchema = z.object({
  model_id: z.string().min(1),
  quant_id: z.string().min(1),
  hardware_id: z.string().min(1),
  runtime_id: z.string().min(1),
  tok_per_s: z.coerce.number().positive().max(5000),
  prompt_tok: z.coerce.number().int().positive().max(1_000_000),
  gen_tok: z.coerce.number().int().positive().max(1_000_000),
  context: z.coerce.number().int().positive().max(1_000_000),
  notes: z.string().trim().max(1000).optional(),
  website: z.string().optional()
});

function withMessage(requestUrl: string, status: "ok" | "error", message: string) {
  const url = new URL("/submit", requestUrl);
  url.searchParams.set("status", status);
  url.searchParams.set("message", message);
  return NextResponse.redirect(url, { status: 303 });
}

function getRateLimitKey(request: Request) {
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? "unknown";
  return hashClientIdentity({ ip, userAgent });
}

export async function POST(request: Request) {
  if (isCrossSitePost(request)) {
    return withMessage(request.url, "error", "Cross-site form posts are blocked.");
  }

  if (!process.env.DATABASE_URL) {
    return withMessage(request.url, "error", "Submissions are temporarily unavailable.");
  }

  const rateLimitKey = getRateLimitKey(request);
  const limit = await checkRateLimit(`submit:${rateLimitKey}`, {
    max: 8,
    windowMs: 10 * 60 * 1000
  });

  if (!limit.allowed) {
    return withMessage(request.url, "error", "Too many submissions. Please retry in about 10 minutes.");
  }

  const formData = await request.formData();
  const input = formSchema.safeParse({
    model_id: formData.get("model_id"),
    quant_id: formData.get("quant_id"),
    hardware_id: formData.get("hardware_id"),
    runtime_id: formData.get("runtime_id"),
    tok_per_s: formData.get("tok_per_s"),
    prompt_tok: formData.get("prompt_tok"),
    gen_tok: formData.get("gen_tok"),
    context: formData.get("context"),
    notes: formData.get("notes") || undefined,
    website: formData.get("website") || undefined
  });

  if (!input.success) {
    return withMessage(request.url, "error", "Invalid submission fields.");
  }

  if (input.data.website) {
    return withMessage(request.url, "ok", "Submission received.");
  }

  const refsExist = await referencesExist({
    modelId: input.data.model_id,
    quantId: input.data.quant_id,
    hardwareId: input.data.hardware_id,
    runtimeId: input.data.runtime_id
  });

  if (!refsExist) {
    return withMessage(request.url, "error", "Invalid model, quantization, hardware, or runtime selection.");
  }

  const possibleDuplicate = await hasRecentDuplicateSubmission({
    modelId: input.data.model_id,
    quantId: input.data.quant_id,
    hardwareId: input.data.hardware_id,
    runtimeId: input.data.runtime_id,
    tokPerS: input.data.tok_per_s,
    promptTok: input.data.prompt_tok,
    genTok: input.data.gen_tok,
    context: input.data.context,
    submitterHash: rateLimitKey
  });

  if (possibleDuplicate) {
    return withMessage(request.url, "ok", "Similar submission already exists from this source in the last 24h.");
  }

  const moderation = evaluateSubmissionModeration({
    tokPerS: input.data.tok_per_s,
    promptTok: input.data.prompt_tok,
    genTok: input.data.gen_tok,
    context: input.data.context,
    notes: input.data.notes
  });

  try {
    await createBenchmarkSubmission({
      modelId: input.data.model_id,
      quantId: input.data.quant_id,
      hardwareId: input.data.hardware_id,
      runtimeId: input.data.runtime_id,
      tokPerS: input.data.tok_per_s,
      promptTok: input.data.prompt_tok,
      genTok: input.data.gen_tok,
      context: input.data.context,
      notes: moderation.sanitizedNotes,
      moderationStatus: moderation.moderationStatus,
      isFlagged: moderation.isFlagged,
      flagReason: moderation.flagReason,
      submitterHash: rateLimitKey,
      source: "anonymous-form"
    });

    if (moderation.moderationStatus === "PENDING") {
      return withMessage(request.url, "ok", "Submission queued for review.");
    }

    return withMessage(request.url, "ok", "Benchmark submitted. Thank you.");
  } catch (error) {
    console.error("benchmark submit error", error);
    return withMessage(request.url, "error", "Could not save submission.");
  }
}
