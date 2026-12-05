import { useCallback, useEffect, useState } from "react";
import { Header } from "./components/Header.tsx";
import { Sidebar } from "./components/Sidebar.tsx";
import { WelcomeScreen } from "./components/WelcomeScreen.tsx";
import { ConversationView } from "./components/ConversationView.tsx";
import { SettingsModal } from "./components/SettingsModal.tsx";
import { BinarySearchAnalyzer } from "./components/BinarySearchAnalyzer.tsx";
import type {
  ApiErrorPayload,
  ChatMessage,
  Conversation,
  ImageAttachment,
  LearnerLevel,
  LearningAction,
  SubjectType,
  TutorMode,
  TutorResponsePayload,
  UserPreferences,
} from "./types/learning.ts";
import {
  clearAllStoredData,
  exportConversationAsMarkdown,
  loadConversations,
  loadPreferences,
  saveConversations,
  savePreferences,
} from "./utils/storage.ts";

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeClientError(err: unknown, autoRetryAttempt?: number): ApiErrorPayload {
  if (
    err &&
    typeof err === "object" &&
    "code" in err &&
    "message" in err &&
    "retryable" in err
  ) {
    const payload = err as ApiErrorPayload;
    return autoRetryAttempt !== undefined
      ? { ...payload, autoRetryAttempt }
      : payload;
  }

  return {
    code: "REQUEST_FAILED",
    message: "Could not reach the AI service right now. Please check your connection and try again.",
    retryable: true,
    ...(autoRetryAttempt !== undefined ? { autoRetryAttempt } : {}),
  };
}

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const [homeQuestion, setHomeQuestion] = useState("");
  const [followUpInput, setFollowUpInput] = useState("");
  const [draftSubject, setDraftSubject] = useState<SubjectType>(() => loadPreferences().defaultSubject);
  const [draftLanguage, setDraftLanguage] = useState<string>(() => loadPreferences().defaultLanguage);
  const [draftLevel, setDraftLevel] = useState<LearnerLevel>(() => loadPreferences().defaultLevel);

  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [binarySearchOpen, setBinarySearchOpen] = useState(false);
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.configured === "boolean") {
          setServerConfigured(data.configured);
        }
      })
      .catch(() => {
        // Ignore silent health check error
      });
  }, []);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  const callTutorApi = useCallback(
    async (params: {
      question: string;
      history: Array<{ role: "user" | "assistant"; content: string }>;
      subject: SubjectType;
      language: string;
      level: LearnerLevel;
      tutorMode: TutorMode;
      action: LearningAction;
      learnerAttempt?: string;
      image?: ImageAttachment;
    }): Promise<TutorResponsePayload> => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 95000);

      try {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            question: params.question,
            history: params.history,
            subject: params.subject,
            language: params.language,
            level: params.level,
            tutorMode: params.tutorMode,
            action: params.action,
            learnerAttempt: params.learnerAttempt,
            image: params.image
              ? { mimeType: params.image.mimeType, data: params.image.data }
              : undefined,
          }),
        });

        const data = await response.json().catch(() => null);
        if (!response.ok) {
          const headerRetryAfter = Number(response.headers.get("Retry-After"));
          const errPayload: ApiErrorPayload = data?.error ?? {
            code: response.status === 429 ? "QUOTA_EXCEEDED" : "NETWORK_ERROR",
            message:
              response.status === 429
                ? "Provider quota limit reached right now. Retrying automatically shortly."
                : "Unable to reach Apna Mentor right now. Please try again.",
            retryable: true,
            retryAfterSeconds:
              Number.isFinite(headerRetryAfter) && headerRetryAfter > 0
                ? headerRetryAfter
                : response.status === 429
                ? 5
                : undefined,
          };
          throw errPayload;
        }

        if (!data || typeof data.answer_markdown !== "string" || !data.answer_markdown.trim()) {
          const invalidErr: ApiErrorPayload = {
            code: "INVALID_RESPONSE",
            message: "Apna Mentor received an incomplete response from the server. Please try again.",
            retryable: true,
          };
          throw invalidErr;
        }

        return data as TutorResponsePayload;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          const timeoutErr: ApiErrorPayload = {
            code: "CLIENT_TIMEOUT",
            message: "The request timed out while waiting for Apna Mentor. Please retry.",
            retryable: true,
          };
          throw timeoutErr;
        }
        throw normalizeClientError(err);
      } finally {
        clearTimeout(timeoutId);
      }
    },
    []
  );

  const handleStartNewQuestion = async (
    promptOverride?: string,
    subjectOverride?: SubjectType,
    image?: ImageAttachment,
    tutorModeOverride?: TutorMode
  ) => {
    const questionText = (promptOverride ?? homeQuestion).trim();
    if ((!questionText && !image) || isLoading) return;

    const chosenSubject = subjectOverride ?? draftSubject;
    const chosenMode: TutorMode = tutorModeOverride ?? "hint_first";
    const initialAction: LearningAction =
      chosenMode === "full_explanation" ? "world_explain" : "hint";

    const convId = makeId();
    const now = Date.now();

    const userDisplayText =
      questionText || "Please examine this uploaded problem image and guide me step by step.";
    const userMessage: ChatMessage = {
      id: makeId(),
      role: "user",
      content: userDisplayText,
      originalQuestion: questionText,
      imageAttachment: image,
      createdAt: now,
      level: draftLevel,
      action: initialAction,
      imagePreviewUrl: image?.previewUrl,
    };

    const initialTitle =
      questionText.length > 52
        ? `${questionText.slice(0, 52).trim()}...`
        : questionText || "Image Problem Session";

    const newConversation: Conversation = {
      id: convId,
      title: initialTitle,
      subject: chosenSubject,
      resolvedSubject: chosenSubject === "auto" ? "general" : chosenSubject,
      language: draftLanguage,
      level: draftLevel,
      tutorMode: chosenMode,
      saved: false,
      createdAt: now,
      updatedAt: now,
      messages: [userMessage],
    };

    setConversations((prev) => [newConversation, ...prev]);
    setBinarySearchOpen(false);
    setActiveConversationId(convId);
    if (!promptOverride) setHomeQuestion("");
    setIsLoading(true);

    try {
      const result = await callTutorApi({
        question: questionText,
        history: [],
        subject: chosenSubject,
        language: draftLanguage,
        level: draftLevel,
        tutorMode: chosenMode,
        action: initialAction,
        image,
      });

      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: result.answer_markdown,
        createdAt: Date.now(),
        subject: result.subject,
        language: result.language,
        level: draftLevel,
        action: initialAction,
        structured: result,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                title: result.title || c.title,
                resolvedSubject: result.subject,
                updatedAt: Date.now(),
                messages: [...c.messages, assistantMsg],
              }
            : c
        )
      );
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        error: normalizeClientError(err),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: Date.now(), messages: [...c.messages, errorMsg] }
            : c
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendFollowUp = async (
    prompt: string,
    action: LearningAction = "clarify",
    image?: ImageAttachment,
    learnerAttempt?: string
  ) => {
    if (!activeConversation || isLoading) return;
    const trimmed = prompt.trim();
    if (!trimmed && !image && !learnerAttempt) return;

    const convId = activeConversation.id;
    const displayContent =
      action === "check_answer" && learnerAttempt
        ? `Check my attempt:\n\n${learnerAttempt}`
        : trimmed || "Please examine this uploaded image in our current session.";

    const userMsg: ChatMessage = {
      id: makeId(),
      role: "user",
      content: displayContent,
      originalQuestion: trimmed,
      learnerAttempt,
      imageAttachment: image,
      createdAt: Date.now(),
      level: activeConversation.level,
      action,
      imagePreviewUrl: image?.previewUrl,
    };

    const priorHistory = activeConversation.messages
      .filter((m) => !m.error && m.content.trim().length > 0)
      .map((m) => ({ role: m.role, content: m.content }));

    const nextMode: TutorMode =
      action === "reveal_answer" ? "full_explanation" : activeConversation.tutorMode;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, tutorMode: nextMode, updatedAt: Date.now(), messages: [...c.messages, userMsg] }
          : c
      )
    );
    if (action === "clarify") setFollowUpInput("");
    setIsLoading(true);

    try {
      const result = await callTutorApi({
        question: trimmed,
        history: priorHistory,
        subject: activeConversation.subject,
        language: activeConversation.language,
        level: activeConversation.level,
        tutorMode: nextMode,
        action,
        learnerAttempt,
        image,
      });

      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: result.answer_markdown,
        createdAt: Date.now(),
        subject: result.subject,
        language: result.language,
        level: activeConversation.level,
        action,
        structured: result,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                resolvedSubject: result.subject || c.resolvedSubject,
                tutorMode:
                  action === "practice" && result.mode_used === "hint"
                    ? "hint_first"
                    : result.mode_used === "full_explanation"
                    ? "full_explanation"
                    : c.tutorMode,
                updatedAt: Date.now(),
                messages: [...c.messages, assistantMsg],
              }
            : c
        )
      );
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        error: normalizeClientError(err),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: Date.now(), messages: [...c.messages, errorMsg] }
            : c
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryOrRegenerate = async (removeMessageId?: string, isAutoRetry = false) => {
    if (!activeConversation || isLoading) return;
    const convId = activeConversation.id;

    const msgs = [...activeConversation.messages];
    let priorAutoRetryAttempt = 0;
    if (removeMessageId) {
      const idx = msgs.findIndex((m) => m.id === removeMessageId);
      if (idx !== -1) {
        priorAutoRetryAttempt = msgs[idx]?.error?.autoRetryAttempt ?? 0;
        msgs.splice(idx, 1);
      }
    } else if (msgs[msgs.length - 1]?.role === "assistant") {
      msgs.pop();
    }

    const nextAutoRetryAttempt = isAutoRetry ? priorAutoRetryAttempt + 1 : 0;

    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastUser) return;

    const historyBeforeLastUser = msgs
      .slice(0, msgs.lastIndexOf(lastUser))
      .filter((m) => !m.error && m.content.trim().length > 0)
      .map((m) => ({ role: m.role, content: m.content }));

    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, messages: msgs, updatedAt: Date.now() } : c))
    );
    setIsLoading(true);

    try {
      const retryQuestion = lastUser.imageAttachment
        ? (lastUser.originalQuestion ?? "")
        : (lastUser.originalQuestion || lastUser.content);

      const result = await callTutorApi({
        question: retryQuestion,
        history: historyBeforeLastUser,
        subject: activeConversation.subject,
        language: activeConversation.language,
        level: activeConversation.level,
        tutorMode: activeConversation.tutorMode,
        action: lastUser.action || "standard",
        learnerAttempt: lastUser.learnerAttempt,
        image: lastUser.imageAttachment,
      });

      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: result.answer_markdown,
        createdAt: Date.now(),
        subject: result.subject,
        language: result.language,
        level: activeConversation.level,
        action: lastUser.action || "standard",
        structured: result,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                resolvedSubject: result.subject || c.resolvedSubject,
                updatedAt: Date.now(),
                messages: [...c.messages, assistantMsg],
              }
            : c
        )
      );
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        error: normalizeClientError(err, nextAutoRetryAttempt),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: Date.now(), messages: [...c.messages, errorMsg] }
            : c
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setBinarySearchOpen(false);
    setActiveConversationId(null);
    setFollowUpInput("");
    setSidebarOpen(false);
  };

  const handleSelectSubjectHome = (subject: SubjectType) => {
    setBinarySearchOpen(false);
    setActiveConversationId(null);
    setDraftSubject(subject);
    setSidebarOpen(false);
  };

  const handleToggleSave = (id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, saved: !c.saved } : c))
    );
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversationId === id) {
      setActiveConversationId(null);
    }
  };

  const handleExportConversation = (id: string) => {
    const conv = conversations.find((c) => c.id === id);
    if (!conv) return;
    const md = exportConversationAsMarkdown(conv);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${conv.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "apna-mentor-session"}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleUpdateConversationSetting = (
    patch: Partial<Pick<Conversation, "subject" | "language" | "level" | "tutorMode">>
  ) => {
    if (!activeConversationId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversationId ? { ...c, ...patch } : c))
    );
  };

  const handleClearAllHistory = () => {
    clearAllStoredData();
    setConversations([]);
    setActiveConversationId(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onGoHome={() => {
          setBinarySearchOpen(false);
          setActiveConversationId(null);
          setDraftSubject("auto");
        }}
        onSelectSubjectHome={handleSelectSubjectHome}
        onOpenBinarySearch={() => {
          setBinarySearchOpen(true);
          setSidebarOpen(false);
        }}
        onNewChat={handleNewChat}
        activeSubject={activeConversation ? activeConversation.subject : draftSubject}
        isOnHome={!activeConversation && !binarySearchOpen}
        isBinarySearchActive={binarySearchOpen}
      />

      <div className="flex-1 flex min-h-0">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          conversations={conversations}
          activeConversationId={binarySearchOpen ? null : activeConversationId}
          onSelectConversation={(id) => {
            setBinarySearchOpen(false);
            setActiveConversationId(id);
          }}
          onNewChat={handleNewChat}
          onToggleSave={handleToggleSave}
          onDeleteConversation={handleDeleteConversation}
          onExportConversation={handleExportConversation}
          theme={preferences.theme}
          onToggleTheme={() =>
            setPreferences((p) => ({ ...p, theme: p.theme === "dark" ? "light" : "dark" }))
          }
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-[calc(100vh-4rem)]">
          {binarySearchOpen ? (
            <BinarySearchAnalyzer
              onBackHome={() => setBinarySearchOpen(false)}
              onPracticeWithTutor={(prompt) =>
                handleStartNewQuestion(prompt, "programming", undefined, "hint_first")
              }
            />
          ) : activeConversation ? (
            <ConversationView
              conversation={activeConversation}
              followUpInput={followUpInput}
              onFollowUpInputChange={setFollowUpInput}
              onSendMessage={handleSendFollowUp}
              onRegenerateLast={() => handleRetryOrRegenerate()}
              onRetryMessage={(msgId, isAuto) => handleRetryOrRegenerate(msgId, isAuto)}
              onSubjectChange={(subject) => handleUpdateConversationSetting({ subject })}
              onLanguageChange={(language) => handleUpdateConversationSetting({ language })}
              onLevelChange={(level) => handleUpdateConversationSetting({ level })}
              onToggleSave={() => handleToggleSave(activeConversation.id)}
              onExport={() => handleExportConversation(activeConversation.id)}
              onClearConversation={() => handleDeleteConversation(activeConversation.id)}
              isLoading={isLoading}
            />
          ) : (
            <WelcomeScreen
              questionInput={homeQuestion}
              onQuestionInputChange={setHomeQuestion}
              onSubmitQuestion={handleStartNewQuestion}
              subject={draftSubject}
              onSubjectChange={setDraftSubject}
              language={draftLanguage}
              onLanguageChange={setDraftLanguage}
              level={draftLevel}
              onLevelChange={setDraftLevel}
              isLoading={isLoading}
              serverConfigured={serverConfigured}
            />
          )}
        </main>
      </div>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={(next) => {
          setPreferences(next);
          setDraftLanguage(next.defaultLanguage);
          setDraftLevel(next.defaultLevel);
          setDraftSubject(next.defaultSubject);
        }}
        conversations={conversations}
        onClearAllHistory={handleClearAllHistory}
      />
    </div>
  );
}
