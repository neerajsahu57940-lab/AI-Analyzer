import type { Conversation, UserPreferences } from "../types/learning.ts";

const CONVERSATIONS_KEY = "ai_analyzer_conversations_v1";
const PREFERENCES_KEY = "ai_analyzer_preferences_v1";

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: "light",
  defaultLanguage: "auto",
  defaultLevel: "school",
  defaultSubject: "auto",
  defaultTutorMode: "hint_first",
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      return { ...DEFAULT_PREFERENCES, theme: prefersDark ? "dark" : "light" };
    }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      theme: parsed.theme === "dark" ? "dark" : "light",
      defaultLanguage: typeof parsed.defaultLanguage === "string" ? parsed.defaultLanguage : "auto",
      defaultLevel:
        parsed.defaultLevel === "beginner" ||
        parsed.defaultLevel === "school" ||
        parsed.defaultLevel === "exam" ||
        parsed.defaultLevel === "advanced"
          ? parsed.defaultLevel
          : "school",
      defaultSubject:
        parsed.defaultSubject === "auto" ||
        parsed.defaultSubject === "math" ||
        parsed.defaultSubject === "reasoning" ||
        parsed.defaultSubject === "programming" ||
        parsed.defaultSubject === "general"
          ? parsed.defaultSubject
          : "auto",
      defaultTutorMode: parsed.defaultTutorMode === "full_explanation" ? "full_explanation" : "hint_first",
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c): c is Conversation => Boolean(c && typeof c.id === "string" && Array.isArray(c.messages)))
      .slice(0, 60)
      .map((c) => {
        const safeSubject =
          c.subject === "auto" ||
          c.subject === "math" ||
          c.subject === "reasoning" ||
          c.subject === "programming" ||
          c.subject === "general"
            ? c.subject
            : "auto";
        const safeResolved =
          c.resolvedSubject === "math" ||
          c.resolvedSubject === "reasoning" ||
          c.resolvedSubject === "programming" ||
          c.resolvedSubject === "general"
            ? c.resolvedSubject
            : "general";
        const safeLevel =
          c.level === "beginner" ||
          c.level === "school" ||
          c.level === "exam" ||
          c.level === "advanced"
            ? c.level
            : "school";
        const safeMessages = c.messages
          .filter(
            (m) =>
              Boolean(
                m &&
                  typeof m.id === "string" &&
                  (m.role === "user" || m.role === "assistant")
              )
          )
          .slice(-50)
          .map((m) => ({
            ...m,
            content: typeof m.content === "string" ? m.content : "",
            createdAt: typeof m.createdAt === "number" ? m.createdAt : Date.now(),
          }));

        return {
          ...c,
          title: typeof c.title === "string" && c.title.trim() ? c.title : "Learning Session",
          subject: safeSubject,
          resolvedSubject: safeResolved,
          language: typeof c.language === "string" && c.language.trim() ? c.language : "auto",
          level: safeLevel,
          tutorMode: c.tutorMode === "full_explanation" ? "full_explanation" : "hint_first",
          saved: Boolean(c.saved),
          createdAt: typeof c.createdAt === "number" ? c.createdAt : Date.now(),
          updatedAt: typeof c.updatedAt === "number" ? c.updatedAt : Date.now(),
          messages: safeMessages,
        };
      });
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    const sanitized = conversations.slice(0, 60).map((conv) => ({
      ...conv,
      messages: conv.messages.map((msg) => ({
        ...msg,
        imagePreviewUrl: undefined,
        imageAttachment: undefined,
      })),
    }));
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota issues without disrupting active session
  }
}

export function clearAllStoredData(): void {
  try {
    localStorage.removeItem(CONVERSATIONS_KEY);
  } catch {
    // Ignore
  }
}

export function exportConversationAsMarkdown(conv: Conversation): string {
  const header = `# ${conv.title}\n\n- Subject: ${conv.resolvedSubject}\n- Level: ${conv.level}\n- Language: ${conv.language}\n- Updated: ${new Date(conv.updatedAt).toLocaleString()}\n\n---\n\n`;
  const body = conv.messages
    .map((m) => {
      const speaker = m.role === "user" ? "Learner" : "Apna Mentor";
      const time = new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      return `## ${speaker} (${time})\n\n${m.content}\n`;
    })
    .join("\n---\n\n");
  return header + body;
}
