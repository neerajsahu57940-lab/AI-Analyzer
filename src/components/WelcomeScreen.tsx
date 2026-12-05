import React, { useState } from "react";
import { ArrowRight, ArrowUp, Calculator, Code2, Globe2, Lightbulb, Loader2 } from "lucide-react";
import {
  EXAMPLE_PROMPT_GROUPS,
  SUBJECT_META,
  WORLD_EXAMPLE_ITEMS,
} from "../constants/learningOptions.ts";
import type { ImageAttachment, LearnerLevel, SubjectType, TutorMode } from "../types/learning.ts";
import { QuestionComposer } from "./QuestionComposer.tsx";

interface WelcomeScreenProps {
  questionInput: string;
  onQuestionInputChange: (val: string) => void;
  onSubmitQuestion: (
    promptOverride?: string,
    subjectOverride?: SubjectType,
    image?: ImageAttachment,
    tutorModeOverride?: TutorMode
  ) => void;
  subject: SubjectType;
  onSubjectChange: (subject: SubjectType) => void;
  language: string;
  onLanguageChange: (language: string) => void;
  level: LearnerLevel;
  onLevelChange: (level: LearnerLevel) => void;
  tutorMode: TutorMode;
  onTutorModeChange: (mode: TutorMode) => void;
  isLoading: boolean;
  serverConfigured: boolean | null;
}

const GROUP_ICONS = {
  math: Calculator,
  reasoning: Lightbulb,
  programming: Code2,
};

export function WelcomeScreen({
  questionInput,
  onQuestionInputChange,
  onSubmitQuestion,
  subject,
  onSubjectChange,
  language,
  onLanguageChange,
  level,
  onLevelChange,
  tutorMode,
  onTutorModeChange,
  isLoading,
  serverConfigured,
}: WelcomeScreenProps) {
  const [worldQuestion, setWorldQuestion] = useState("");

  const orderedGroups =
    subject === "math" || subject === "reasoning" || subject === "programming"
      ? [
          ...EXAMPLE_PROMPT_GROUPS.filter((g) => g.subject === subject),
          ...EXAMPLE_PROMPT_GROUPS.filter((g) => g.subject !== subject),
        ]
      : EXAMPLE_PROMPT_GROUPS;

  const handleWorldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!worldQuestion.trim() || isLoading) return;
    const text = worldQuestion.trim();
    setWorldQuestion("");
    onSubmitQuestion(text, "general", undefined, "full_explanation");
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-8 sm:py-10">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Hero Headline + Focal Composer */}
        <section aria-labelledby="analyzer-hero-heading" className="space-y-6">
          <div className="space-y-3 max-w-2xl">
            <h1
              id="analyzer-hero-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]"
            >
              A tutor that helps you discover the answer.
            </h1>
            <p className="text-base sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Ask any Mathematics, Logical Reasoning, or Programming problem—AI Analyzer guides you with hints first, and reveals the full step-by-step explanation whenever you ask for it.
            </p>
          </div>

          {serverConfigured === false && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
            >
              AI responses require <code className="font-mono font-medium">GEMINI_API_KEY</code> to be configured on the server.
            </div>
          )}

          <QuestionComposer
            value={questionInput}
            onChange={onQuestionInputChange}
            onSubmit={(img) => onSubmitQuestion(undefined, undefined, img)}
            subject={subject}
            onSubjectChange={onSubjectChange}
            language={language}
            onLanguageChange={onLanguageChange}
            level={level}
            onLevelChange={onLevelChange}
            tutorMode={tutorMode}
            onTutorModeChange={onTutorModeChange}
            isLoading={isLoading}
            variant="hero"
          />
        </section>

        {/* Grouped Problem-Solving Boxes: Maths, Reasoning, Programming */}
        <section aria-labelledby="examples-heading" className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2
              id="examples-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Practice problems with Hint-First guidance
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Start with a clue, then ask for the full solution when ready
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {orderedGroups.map((group) => {
              const Icon = GROUP_ICONS[group.subject];
              const meta = SUBJECT_META[group.subject];
              const isHighlighted = subject === group.subject;

              return (
                <div
                  key={group.subject}
                  className={`rounded-xl border p-4 space-y-3.5 transition-colors ${
                    isHighlighted
                      ? `${meta.accentBg} ${meta.accentBorder}`
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${meta.accentBg} ${meta.accentBorder} ${meta.accentText}`}
                    >
                      <Icon className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {group.heading}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                        {group.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {group.items.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        disabled={isLoading}
                        onClick={() => onSubmitQuestion(item.prompt, group.subject, undefined, "hint_first")}
                        className="w-full text-left p-3 rounded-lg bg-slate-50/80 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70 hover:border-slate-300 dark:hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors group disabled:opacity-60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11.5px] font-semibold ${meta.accentText}`}>
                            {item.tag}
                          </span>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-transform group-hover:translate-x-0.5 shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100 leading-snug">
                          {item.title}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4th Box: Ask Any Question in the World (Complete Explanation) */}
          <div
            id="world-qa-box"
            className={`rounded-2xl border p-5 sm:p-6 space-y-5 transition-colors ${
              subject === "general"
                ? "bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400">
                  <Globe2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Ask Any Question in the World
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Curious about science, space, history, economics, technology, or how anything works? Ask any question here for a complete, clear explanation.
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Complete Explanation Mode
              </span>
            </div>

            <form onSubmit={handleWorldSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={worldQuestion}
                onChange={(e) => setWorldQuestion(e.target.value)}
                maxLength={4000}
                placeholder="Ask any question in the world (e.g., How does GPS calculate my exact location?)"
                aria-label="Ask any question in the world for a complete explanation"
                className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <button
                type="submit"
                disabled={!worldQuestion.trim() || isLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap shrink-0"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Explaining...</span>
                  </>
                ) : (
                  <>
                    <span>Explain Completely</span>
                    <ArrowUp className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {WORLD_EXAMPLE_ITEMS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  disabled={isLoading}
                  onClick={() =>
                    onSubmitQuestion(item.prompt, "general", undefined, "full_explanation")
                  }
                  className="text-left p-3 rounded-lg bg-slate-50/80 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70 hover:border-blue-300 dark:hover:border-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors group disabled:opacity-60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold text-blue-700 dark:text-blue-400">
                      {item.tag}
                    </span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-transform group-hover:translate-x-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100 leading-snug">
                    {item.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Quiet instructional disclaimer */}
        <footer className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>
            AI Analyzer helps you reason through problems step by step. Always verify critical exam work or production code.
          </span>
          <span>No sign-in required · Saved locally in your browser</span>
        </footer>
      </div>
    </div>
  );
}
