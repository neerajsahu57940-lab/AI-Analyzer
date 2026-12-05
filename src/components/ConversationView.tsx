import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  Eye,
  Flag,
  HelpCircle,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { LANGUAGE_OPTIONS, LEVEL_OPTIONS, SUBJECT_META } from "../constants/learningOptions.ts";
import type {
  ChatMessage,
  Conversation,
  ImageAttachment,
  LearnerLevel,
  LearningAction,
  SubjectType,
} from "../types/learning.ts";
import { MarkdownRenderer } from "./MarkdownRenderer.tsx";
import { QuestionComposer } from "./QuestionComposer.tsx";

interface ConversationViewProps {
  conversation: Conversation;
  followUpInput: string;
  onFollowUpInputChange: (val: string) => void;
  onSendMessage: (
    prompt: string,
    action?: LearningAction,
    image?: ImageAttachment,
    learnerAttempt?: string
  ) => void;
  onRegenerateLast: () => void;
  onRetryMessage: (messageId: string, isAutoRetry?: boolean) => void;
  onSubjectChange: (subject: SubjectType) => void;
  onLanguageChange: (language: string) => void;
  onLevelChange: (level: LearnerLevel) => void;
  onToggleSave: () => void;
  onExport: () => void;
  onClearConversation: () => void;
  isLoading: boolean;
}

export function ConversationView({
  conversation,
  followUpInput,
  onFollowUpInputChange,
  onSendMessage,
  onRegenerateLast,
  onRetryMessage,
  onSubjectChange,
  onLanguageChange,
  onLevelChange,
  onToggleSave,
  onExport,
  onClearConversation,
  isLoading,
}: ConversationViewProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [showCheckAnswerBox, setShowCheckAnswerBox] = useState(false);
  const [attemptText, setAttemptText] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setSpeechSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [conversation.messages.length, isLoading]);

  const handleCopyAnswer = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSpeakToggle = (msg: ChatMessage) => {
    if (!speechSupported) return;
    try {
      if (speakingId === msg.id) {
        window.speechSynthesis.cancel();
        setSpeakingId(null);
        return;
      }
      window.speechSynthesis.cancel();

      const plain = msg.content
        .replace(/```[\s\S]*?```/g, " Code block omitted. ")
        .replace(/[$#*`_~>]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const utterance = new SpeechSynthesisUtterance(plain);
      const matched = LANGUAGE_OPTIONS.find((l) => l.code === (msg.language || conversation.language));
      if (matched?.speechLocale) {
        utterance.lang = matched.speechLocale;
      }
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      setSpeakingId(msg.id);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingId(null);
    }
  };

  const handleSubmitAttempt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attemptText.trim() || isLoading) return;
    const latestPractice = [...conversation.messages]
      .reverse()
      .find((m) => m.role === "assistant" && m.structured?.practice_prompt)?.structured?.practice_prompt;
    onSendMessage(
      latestPractice || "Please check my solution attempt against our current problem.",
      "check_answer",
      undefined,
      attemptText.trim()
    );
    setAttemptText("");
    setShowCheckAnswerBox(false);
  };

  const meta = SUBJECT_META[conversation.resolvedSubject] ?? SUBJECT_META.general;
  const lastAssistantMsg = [...conversation.messages]
    .reverse()
    .find((m) => m.role === "assistant" && !m.error);
  const levelLabel = LEVEL_OPTIONS.find((l) => l.id === conversation.level)?.label || "School";
  const isHintActive = lastAssistantMsg?.structured?.mode_used === "hint";

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Conversation Header Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
            {conversation.title}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className={`font-medium ${meta.accentText}`}>{meta.label}</span>
            <span aria-hidden="true">·</span>
            <span>{conversation.tutorMode === "hint_first" ? "Hint-First Tutor" : "Complete Explanation"}</span>
            <span aria-hidden="true">·</span>
            <span>{levelLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {conversation.language === "auto"
                ? `Auto (${lastAssistantMsg?.language || "Detecting"})`
                : conversation.language}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={conversation.saved ? "Remove bookmark" : "Save conversation"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap ${
              conversation.saved
                ? "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${conversation.saved ? "fill-current" : ""}`} aria-hidden="true" />
            <span>{conversation.saved ? "Saved" : "Save"}</span>
          </button>

          <button
            type="button"
            onClick={onExport}
            aria-label="Export conversation as Markdown"
            title="Export as Markdown"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onClearConversation();
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 whitespace-nowrap"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              aria-label="Clear conversation messages"
              title="Clear chat"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Thread */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {conversation.messages.map((msg, idx) => {
            const timeLabel = new Date(msg.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });
            const isLastMessage = idx === conversation.messages.length - 1;

            if (msg.role === "user") {
              return (
                <article
                  key={msg.id}
                  aria-label="Your question"
                  className="flex justify-end"
                >
                  <div className="max-w-[88%] sm:max-w-[80%] rounded-2xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/70 px-4 py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3 text-xs text-blue-800/80 dark:text-blue-300/80 tabular-nums">
                      <span className="font-semibold">You</span>
                      <span>{timeLabel}</span>
                    </div>
                    {msg.imagePreviewUrl && (
                      <img
                        src={msg.imagePreviewUrl}
                        alt="Uploaded problem"
                        className="max-h-56 w-auto rounded-lg border border-blue-200 dark:border-blue-800 object-contain"
                      />
                    )}
                    <div className="text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words">
                      {msg.content}
                    </div>
                  </div>
                </article>
              );
            }

            if (msg.error) {
              return (
                <QuotaErrorCard
                  key={msg.id}
                  msg={msg}
                  isLastMessage={isLastMessage}
                  isLoading={isLoading}
                  onRetry={(isAuto) => onRetryMessage(msg.id, isAuto)}
                />
              );
            }

            const msgMeta = SUBJECT_META[msg.subject || conversation.resolvedSubject] ?? SUBJECT_META.general;
            const assumptions = Array.isArray(msg.structured?.assumptions)
              ? msg.structured.assumptions
              : [];
            const msgModeLabel =
              msg.structured?.mode_used === "hint" ? "Guiding Hint" : "Complete Explanation";

            return (
              <article
                key={msg.id}
                aria-label="Apna Mentor response"
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-2xs"
              >
                {/* Header metadata (unboxed) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Apna Mentor
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${msgMeta.accentText}`}>{msgMeta.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-blue-700 dark:text-blue-400">{msgModeLabel}</span>
                    {msg.language && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.language}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{timeLabel}</span>
                  </div>

                  {/* Utility actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyAnswer(msg)}
                      aria-label="Copy response"
                      title="Copy response"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => handleSpeakToggle(msg)}
                        aria-label={speakingId === msg.id ? "Stop reading aloud" : "Read response aloud"}
                        title={speakingId === msg.id ? "Stop reading" : "Read aloud"}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Listen</span>
                          </>
                        )}
                      </button>
                    )}

                    {isLastMessage && (
                      <button
                        type="button"
                        onClick={onRegenerateLast}
                        disabled={isLoading}
                        aria-label="Regenerate response"
                        title="Regenerate response"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Regenerate</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onSendMessage(
                          "Please re-check the previous explanation carefully. Something looked unclear or might need correction.",
                          "report_fix"
                        )
                      }
                      disabled={isLoading}
                      aria-label="Report unclear or incorrect step and request verification"
                      title="Report unclear or check for errors"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 transition-colors disabled:opacity-50"
                    >
                      <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="sr-only sm:not-sr-only">Verify</span>
                    </button>
                  </div>
                </div>

                {/* Assumptions callout if present */}
                {assumptions.length > 0 && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">Assumptions: </span>
                    {assumptions.join(" · ")}
                  </div>
                )}

                {/* Main Markdown + KaTeX + Code explanation */}
                <MarkdownRenderer content={msg.content} />
              </article>
            );
          })}

          {/* Loading state */}
          {isLoading && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300"
            >
              <Loader2 className="w-4.5 h-4.5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" aria-hidden="true" />
              <span>Apna Mentor is thinking through the next step with you...</span>
            </div>
          )}

          {/* Instructional Quick Actions below latest valid response */}
          {!isLoading && lastAssistantMsg && (
            <div className="space-y-3 pt-1">
              {isHintActive ? (
                <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/90 dark:border-blue-800/80 p-4 space-y-3">
                  <p className="text-xs font-medium text-blue-900 dark:text-blue-200">
                    Try solving with this hint! Need another clue, want to test your attempt, or ready for the complete answer?
                  </p>
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Discovery tutor actions">
                    <button
                      type="button"
                      onClick={() =>
                        onSendMessage(
                          "Please give me the complete explanation and final answer now.",
                          "reveal_answer"
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Show Complete Answer &amp; Explanation</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSendMessage(
                          "Give me one more progressive hint without revealing the final answer yet.",
                          "next_hint"
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-300 dark:hover:border-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span>Give Another Hint</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCheckAnswerBox((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap ${
                        showCheckAnswerBox
                          ? "bg-violet-600 text-white border-violet-600"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-violet-300 dark:hover:border-violet-700"
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${showCheckAnswerBox ? "text-white" : "text-violet-600 dark:text-violet-400"}`}
                        aria-hidden="true"
                      />
                      <span>Check My Attempt</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSendMessage("Explain this hint more simply.", "simpler")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      <span>Simpler Hint</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Learning actions">
                  <button
                    type="button"
                    onClick={() => onSendMessage("Explain the previous concept more simply.", "simpler")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Explain more simply</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSendMessage("Show another valid method to solve this.", "another_method")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50/50 dark:hover:bg-amber-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span>Show another method</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSendMessage("Give me a concrete worked example.", "example")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Give an example</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCheckAnswerBox((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap ${
                      showCheckAnswerBox
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-violet-300 dark:hover:border-violet-700 hover:bg-violet-50/50 dark:hover:bg-violet-950/30"
                    }`}
                  >
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${showCheckAnswerBox ? "text-white" : "text-violet-600 dark:text-violet-400"}`}
                      aria-hidden="true"
                    />
                    <span>Check my answer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSendMessage("Give me one related practice question to try.", "practice")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <span>Practice question</span>
                  </button>
                </div>
              )}

              {/* Interactive Check My Answer box */}
              {showCheckAnswerBox && (
                <form
                  onSubmit={handleSubmitAttempt}
                  className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 space-y-3"
                >
                  <label
                    htmlFor="learner-attempt-input"
                    className="block text-xs font-semibold text-slate-800 dark:text-slate-100"
                  >
                    Share your solution steps or final answer for feedback
                  </label>
                  <textarea
                    id="learner-attempt-input"
                    rows={3}
                    maxLength={32000}
                    value={attemptText}
                    onChange={(e) => setAttemptText(e.target.value)}
                    placeholder="Type your steps, equation, or code attempt here..."
                    className="w-full rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCheckAnswerBox(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!attemptText.trim() || isLoading}
                      className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                    >
                      Check my attempt
                    </button>
                  </div>
                </form>
              )}

              {/* Follow-up suggestions */}
              {Array.isArray(lastAssistantMsg.structured?.follow_up_suggestions) &&
                lastAssistantMsg.structured.follow_up_suggestions.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Suggested follow-ups
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {lastAssistantMsg.structured.follow_up_suggestions.map((suggestion, sIdx) => (
                        <button
                          key={`${sIdx}-${suggestion}`}
                          type="button"
                          onClick={() => onSendMessage(suggestion, "clarify")}
                          className="text-left px-3 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-200 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Follow-up Composer */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-950/95 px-4 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto">
          <QuestionComposer
            value={followUpInput}
            onChange={onFollowUpInputChange}
            onSubmit={(img) => onSendMessage(followUpInput, "clarify", img)}
            subject={conversation.subject}
            onSubjectChange={onSubjectChange}
            language={conversation.language}
            onLanguageChange={onLanguageChange}
            level={conversation.level}
            onLevelChange={onLevelChange}
            isLoading={isLoading}
            variant="inline"
            placeholder="Share your attempt, ask for the full answer, or ask a follow-up question..."
          />
        </div>
      </div>
    </div>
  );
}

interface QuotaErrorCardProps {
  msg: ChatMessage;
  isLastMessage: boolean;
  isLoading: boolean;
  onRetry: (isAutoRetry?: boolean) => void;
}

const MAX_AUTO_RETRIES = 4;

function QuotaErrorCard({ msg, isLastMessage, isLoading, onRetry }: QuotaErrorCardProps) {
  const err = msg.error!;
  const isQuotaError = err.code === "QUOTA_EXCEEDED" || Boolean(err.retryAfterSeconds);
  const autoRetriesUsed = err.autoRetryAttempt ?? 0;
  const canAutoRetry = Boolean(
    isLastMessage && isQuotaError && err.retryable && autoRetriesUsed < MAX_AUTO_RETRIES
  );
  const initialSeconds = Math.max(2, err.retryAfterSeconds ?? 5);

  const [secondsLeft, setSecondsLeft] = useState<number>(initialSeconds);
  const [autoRetryActive, setAutoRetryActive] = useState<boolean>(canAutoRetry);
  const triggeredRef = useRef(false);
  const onRetryRef = useRef(onRetry);

  useEffect(() => {
    onRetryRef.current = onRetry;
  }, [onRetry]);

  useEffect(() => {
    if (!autoRetryActive || isLoading || !isLastMessage) return;
    if (secondsLeft <= 0) {
      if (!triggeredRef.current) {
        triggeredRef.current = true;
        onRetryRef.current(true);
      }
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoRetryActive, secondsLeft, isLoading, isLastMessage]);

  return (
    <article
      role="alert"
      aria-live="polite"
      className="rounded-2xl bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-800/80 p-4 space-y-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1 flex-1">
          <p className="text-sm font-semibold text-red-900 dark:text-red-200">
            {isQuotaError ? "Provider quota limit reached" : "Could not generate response"}
          </p>
          <p className="text-sm text-red-800 dark:text-red-300 leading-relaxed">{err.message}</p>
          {autoRetryActive && !isLoading && (
            <p className="text-xs font-medium text-red-700 dark:text-red-300 tabular-nums pt-0.5">
              Retrying automatically in {secondsLeft}s (attempt {autoRetriesUsed + 1} of {MAX_AUTO_RETRIES})...
            </p>
          )}
          {isQuotaError && autoRetriesUsed >= MAX_AUTO_RETRIES && !isLoading && (
            <p className="text-xs font-medium text-red-700 dark:text-red-300 pt-0.5">
              Automatic retries paused after {MAX_AUTO_RETRIES} attempts. Click Retry Now when ready.
            </p>
          )}
        </div>
      </div>

      {err.retryable && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoRetryActive(false);
              onRetry(false);
            }}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-950/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry Now</span>
          </button>

          {autoRetryActive && (
            <button
              type="button"
              onClick={() => setAutoRetryActive(false)}
              className="px-3 py-2 rounded-lg text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100/70 dark:hover:bg-red-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 transition-colors"
            >
              Cancel Auto-Retry
            </button>
          )}
        </div>
      )}
    </article>
  );
}
