import { Menu, Plus, SearchCode } from "lucide-react";
import type { SubjectType } from "../types/learning.ts";

interface HeaderProps {
  onToggleSidebar: () => void;
  onGoHome: () => void;
  onSelectSubjectHome: (subject: SubjectType) => void;
  onOpenBinarySearch: () => void;
  onNewChat: () => void;
  activeSubject: SubjectType;
  isOnHome: boolean;
  isBinarySearchActive: boolean;
}

export function Header({
  onToggleSidebar,
  onGoHome,
  onSelectSubjectHome,
  onOpenBinarySearch,
  onNewChat,
  activeSubject,
  isOnHome,
  isBinarySearchActive,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
      {/* Zone 1: Brand Title */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle conversation history"
          title="Conversation history"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg py-1 pr-1 whitespace-nowrap shrink-0"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" className="fill-blue-600 dark:fill-blue-500" />
            <circle cx="13" cy="13" r="4.5" className="stroke-white" strokeWidth="1.9" />
            <path
              d="M16.5 16.5L20 20"
              className="stroke-white"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Apna Mentor
          </span>
        </button>

        {/* Mobile quick icon for Binary Search */}
        <button
          type="button"
          onClick={onOpenBinarySearch}
          aria-label="Open Binary Search Analyzer"
          title="Binary Search Analyzer"
          className={`md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            isBinarySearchActive
              ? "bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-400"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <SearchCode className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Zone 2: Concise single-line navigation links */}
      <nav
        aria-label="Primary navigation"
        className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
      >
        <button
          type="button"
          onClick={() => onSelectSubjectHome("math")}
          className={`py-1 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm transition-colors whitespace-nowrap shrink-0 ${
            isOnHome && !isBinarySearchActive && activeSubject === "math"
              ? "text-emerald-700 dark:text-emerald-400 underline"
              : ""
          }`}
        >
          Maths
        </button>
        <button
          type="button"
          onClick={() => onSelectSubjectHome("reasoning")}
          className={`py-1 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm transition-colors whitespace-nowrap shrink-0 ${
            isOnHome && !isBinarySearchActive && activeSubject === "reasoning"
              ? "text-amber-700 dark:text-amber-400 underline"
              : ""
          }`}
        >
          Reasoning
        </button>
        <button
          type="button"
          onClick={() => onSelectSubjectHome("programming")}
          className={`py-1 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm transition-colors whitespace-nowrap shrink-0 ${
            isOnHome && !isBinarySearchActive && activeSubject === "programming"
              ? "text-violet-700 dark:text-violet-400 underline"
              : ""
          }`}
        >
          Coding
        </button>
        <button
          type="button"
          onClick={() => onSelectSubjectHome("general")}
          className={`py-1 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm transition-colors whitespace-nowrap shrink-0 ${
            isOnHome && !isBinarySearchActive && activeSubject === "general"
              ? "text-blue-700 dark:text-blue-400 underline"
              : ""
          }`}
        >
          World Q&amp;A
        </button>
        <button
          type="button"
          onClick={onOpenBinarySearch}
          aria-label="Open Binary Search Analyzer"
          title="Trace Binary Search on any sorted array"
          className={`inline-flex items-center gap-1.5 py-1 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm transition-colors whitespace-nowrap shrink-0 ${
            isBinarySearchActive ? "text-violet-700 dark:text-violet-400 underline font-semibold" : ""
          }`}
        >
          <SearchCode className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Binary Search</span>
        </button>
      </nav>

      {/* Zone 3: 1 Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onNewChat}
          aria-label="Start a new learning conversation"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Chat</span>
        </button>
      </div>
    </header>
  );
}
