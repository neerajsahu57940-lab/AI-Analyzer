import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  CACHE_LIMITS,
  generateTutorAnswer,
  getProviderConfig,
  ProviderError,
  type ChatTurn,
  type ImageAttachment,
  type LearnerLevel,
  type LearningAction,
  type SubjectType,
  type TutorMode,
} from "./server/aiProvider.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_SUBJECTS = new Set<SubjectType>(["auto", "math", "reasoning", "programming", "general"]);
const ALLOWED_LEVELS = new Set<LearnerLevel>(["beginner", "school", "exam", "advanced"]);
const ALLOWED_MODES = new Set<TutorMode>(["hint_first", "full_explanation"]);
const ALLOWED_ACTIONS = new Set<LearningAction>([
  "standard",
  "hint",
  "next_hint",
  "reveal_answer",
  "world_explain",
  "simpler",
  "another_method",
  "example",
  "practice",
  "check_answer",
  "clarify",
  "report_fix",
]);
const ALLOWED_IMAGE_MIME = new Set<ImageAttachment["mimeType"]>(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_QUESTION_CHARS = 32000;
const MAX_HISTORY_TURNS = 60;
const MAX_HISTORY_TURN_CHARS = 16000;

function validateAndSanitizeRequest(body: unknown): {
  question: string;
  history: ChatTurn[];
  subject: SubjectType;
  language: string;
  level: LearnerLevel;
  tutorMode: TutorMode;
  action: LearningAction;
  learnerAttempt?: string;
  image?: ImageAttachment;
} {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ProviderError("INVALID_REQUEST", "Request body must be a JSON object.", 400, false);
  }

  const payload = body as Record<string, unknown>;

  const rawQuestion = typeof payload.question === "string" ? payload.question.trim() : "";
  if (rawQuestion.length > MAX_QUESTION_CHARS) {
    throw new ProviderError(
      "INPUT_TOO_LONG",
      `Question must be ${MAX_QUESTION_CHARS} characters or fewer.`,
      400,
      false
    );
  }

  const subject: SubjectType =
    typeof payload.subject === "string" && ALLOWED_SUBJECTS.has(payload.subject as SubjectType)
      ? (payload.subject as SubjectType)
      : "auto";

  const level: LearnerLevel =
    typeof payload.level === "string" && ALLOWED_LEVELS.has(payload.level as LearnerLevel)
      ? (payload.level as LearnerLevel)
      : "school";

  const tutorMode: TutorMode =
    typeof payload.tutorMode === "string" && ALLOWED_MODES.has(payload.tutorMode as TutorMode)
      ? (payload.tutorMode as TutorMode)
      : "hint_first";

  const action: LearningAction =
    typeof payload.action === "string" && ALLOWED_ACTIONS.has(payload.action as LearningAction)
      ? (payload.action as LearningAction)
      : "standard";

  const rawLanguage = typeof payload.language === "string" ? payload.language.trim() : "auto";
  const language = rawLanguage ? rawLanguage.slice(0, 60) : "auto";

  let learnerAttempt: string | undefined;
  if (typeof payload.learnerAttempt === "string" && payload.learnerAttempt.trim()) {
    if (payload.learnerAttempt.trim().length > MAX_QUESTION_CHARS) {
      throw new ProviderError(
        "INPUT_TOO_LONG",
        `Your attempt must be ${MAX_QUESTION_CHARS} characters or fewer.`,
        400,
        false
      );
    }
    learnerAttempt = payload.learnerAttempt.trim();
  }

  let image: ImageAttachment | undefined;
  if (payload.image !== undefined && payload.image !== null) {
    if (typeof payload.image !== "object" || Array.isArray(payload.image)) {
      throw new ProviderError("INVALID_IMAGE", "Invalid image attachment format.", 400, false);
    }
    const imgObj = payload.image as Record<string, unknown>;
    const mimeType = typeof imgObj.mimeType === "string" ? imgObj.mimeType.trim() : "";
    const rawData = typeof imgObj.data === "string" ? imgObj.data : "";
    const data = rawData.replace(/\s+/g, "");

    if (!ALLOWED_IMAGE_MIME.has(mimeType as ImageAttachment["mimeType"])) {
      throw new ProviderError(
        "INVALID_IMAGE_TYPE",
        "Unsupported image format. Please upload a PNG, JPEG, or WebP image.",
        400,
        false
      );
    }

    if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) {
      throw new ProviderError("INVALID_IMAGE_DATA", "Image data is unreadable or corrupted.", 400, false);
    }

    const estimatedBytes = Math.ceil((data.length * 3) / 4);
    if (estimatedBytes > MAX_IMAGE_BYTES) {
      throw new ProviderError(
        "IMAGE_TOO_LARGE",
        "Image is too large. Please choose an image under 20 MB.",
        400,
        false
      );
    }

    image = {
      mimeType: mimeType as ImageAttachment["mimeType"],
      data,
    };
  }

  if (!rawQuestion && !image && !learnerAttempt) {
    throw new ProviderError(
      "EMPTY_QUESTION",
      "Please enter a question or attach an image of a problem.",
      400,
      false
    );
  }

  const history: ChatTurn[] = [];
  if (Array.isArray(payload.history)) {
    for (const item of payload.history.slice(-MAX_HISTORY_TURNS)) {
      if (item && typeof item === "object") {
        const turn = item as Record<string, unknown>;
        const role = turn.role === "assistant" ? "assistant" : turn.role === "user" ? "user" : null;
        const content = typeof turn.content === "string" ? turn.content.trim() : "";
        if (role && content) {
          history.push({ role, content: content.slice(0, MAX_HISTORY_TURN_CHARS) });
        }
      }
    }
  }

  return {
    question: rawQuestion,
    history,
    subject,
    language,
    level,
    tutorMode,
    action,
    learnerAttempt,
    image,
  };
}

async function startServer() {
  const app = express();
  app.set("trust proxy", true);

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.use(express.json({ limit: "30mb" }));

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({
        error: {
          code: "MALFORMED_JSON",
          message: "Malformed JSON request body.",
          retryable: false,
        },
      });
      return;
    }
    if ((err as { type?: string })?.type === "entity.too.large") {
      res.status(413).json({
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Uploaded content exceeds the 20 MB image limit.",
          retryable: false,
        },
      });
      return;
    }
    next(err);
  });

  app.get("/api/health", (_req, res) => {
    const config = getProviderConfig();
    res.json({
      ok: true,
      provider: config.provider,
      model: config.model,
      fallbackModel: config.fallbackModel,
      configured: config.configured,
      appRateLimit: "disabled",
      limits: {
        maxQuestionChars: MAX_QUESTION_CHARS,
        maxImageMb: Math.round(MAX_IMAGE_BYTES / (1024 * 1024)),
        maxHistoryTurns: MAX_HISTORY_TURNS,
        cacheMaxEntries: CACHE_LIMITS.maxEntries,
        cacheTtlMinutes: Math.round(CACHE_LIMITS.ttlMs / 60000),
      },
    });
  });

  app.post("/api/ask", async (req, res) => {
    try {
      const validated = validateAndSanitizeRequest(req.body);
      const { data, cached } = await generateTutorAnswer(validated);
      res.setHeader("X-AI-Cache", cached ? "HIT" : "MISS");
      res.json(data);
    } catch (err) {
      if (err instanceof ProviderError) {
        if (err.retryAfterSeconds) {
          res.setHeader("Retry-After", String(err.retryAfterSeconds));
        }
        res.status(err.statusCode).json({
          error: {
            code: err.code,
            message: err.message,
            retryable: err.retryable,
            retryAfterSeconds: err.retryAfterSeconds,
          },
        });
        return;
      }

      console.error("[Apna Mentor] Unexpected error handling /api/ask");
      res.status(500).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "Something went wrong while preparing your explanation. Please try again.",
          retryable: true,
        },
      });
    }
  });

  app.use("/api/*", (_req, res) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "API endpoint not found.",
        retryable: false,
      },
    });
  });

  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Application build not found.");
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Apna Mentor server running on http://0.0.0.0:${port}`);
  });
}

startServer();
