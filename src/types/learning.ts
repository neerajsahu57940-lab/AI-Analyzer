export type SubjectType = "auto" | "math" | "reasoning" | "programming" | "general";
export type ResolvedSubject = "math" | "reasoning" | "programming" | "general";
export type LearnerLevel = "beginner" | "school" | "exam" | "advanced";
export type TutorMode = "hint_first" | "full_explanation";
export type ModeUsed = "hint" | "full_explanation";

export type LearningAction =
  | "standard"
  | "hint"
  | "next_hint"
  | "reveal_answer"
  | "world_explain"
  | "simpler"
  | "another_method"
  | "example"
  | "practice"
  | "check_answer"
  | "clarify"
  | "report_fix";

export interface ImageAttachment {
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  data: string;
  previewUrl?: string;
  name?: string;
}

export interface CodeBlockMeta {
  language: string;
  filename: string;
  summary: string;
}

export interface TutorResponsePayload {
  language: string;
  subject: ResolvedSubject;
  title: string;
  mode_used: ModeUsed;
  needs_clarification: boolean;
  answer_markdown: string;
  code_blocks: CodeBlockMeta[];
  assumptions: string[];
  follow_up_suggestions: string[];
  practice_prompt: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  retryable: boolean;
  retryAfterSeconds?: number;
  autoRetryAttempt?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  originalQuestion?: string;
  learnerAttempt?: string;
  imageAttachment?: ImageAttachment;
  createdAt: number;
  subject?: ResolvedSubject;
  language?: string;
  level?: LearnerLevel;
  action?: LearningAction;
  imagePreviewUrl?: string;
  structured?: TutorResponsePayload;
  error?: ApiErrorPayload;
}

export interface Conversation {
  id: string;
  title: string;
  subject: SubjectType;
  resolvedSubject: ResolvedSubject;
  language: string;
  level: LearnerLevel;
  tutorMode: TutorMode;
  saved: boolean;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface UserPreferences {
  theme: "light" | "dark";
  defaultLanguage: string;
  defaultLevel: LearnerLevel;
  defaultSubject: SubjectType;
  defaultTutorMode: TutorMode;
}
