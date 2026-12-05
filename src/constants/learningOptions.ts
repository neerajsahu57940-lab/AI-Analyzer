import type { LearnerLevel, ResolvedSubject, SubjectType } from "../types/learning.ts";

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  speechLocale?: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "auto", label: "Auto-detect", nativeLabel: "Match my message" },
  { code: "English", label: "English", nativeLabel: "English", speechLocale: "en-US" },
  { code: "Hindi", label: "Hindi", nativeLabel: "हिन्दी", speechLocale: "hi-IN" },
  { code: "Spanish", label: "Spanish", nativeLabel: "Español", speechLocale: "es-ES" },
  { code: "French", label: "French", nativeLabel: "Français", speechLocale: "fr-FR" },
  { code: "Bengali", label: "Bengali", nativeLabel: "বাংলা", speechLocale: "bn-IN" },
  { code: "Tamil", label: "Tamil", nativeLabel: "தமிழ்", speechLocale: "ta-IN" },
  { code: "Telugu", label: "Telugu", nativeLabel: "తెలుగు", speechLocale: "te-IN" },
  { code: "Marathi", label: "Marathi", nativeLabel: "मराठी", speechLocale: "mr-IN" },
  { code: "Gujarati", label: "Gujarati", nativeLabel: "ગુજરાતી", speechLocale: "gu-IN" },
  { code: "Kannada", label: "Kannada", nativeLabel: "ಕನ್ನಡ", speechLocale: "kn-IN" },
  { code: "Portuguese", label: "Portuguese", nativeLabel: "Português", speechLocale: "pt-BR" },
  { code: "German", label: "German", nativeLabel: "Deutsch", speechLocale: "de-DE" },
  { code: "Arabic", label: "Arabic", nativeLabel: "العربية", speechLocale: "ar-SA" },
  { code: "Japanese", label: "Japanese", nativeLabel: "日本語", speechLocale: "ja-JP" },
  { code: "Korean", label: "Korean", nativeLabel: "한국어", speechLocale: "ko-KR" },
  { code: "Chinese (Simplified)", label: "Chinese", nativeLabel: "简体中文", speechLocale: "zh-CN" },
];

export interface LevelOption {
  id: LearnerLevel;
  label: string;
  description: string;
}

export const LEVEL_OPTIONS: LevelOption[] = [
  { id: "beginner", label: "Beginner", description: "Plain intuition & gentle steps" },
  { id: "school", label: "School", description: "Clear textbook steps & reasoning" },
  { id: "exam", label: "Exam Prep", description: "Methods, checks & common traps" },
  { id: "advanced", label: "Advanced", description: "Rigorous proofs & complexity" },
];

export interface SubjectOption {
  id: SubjectType;
  label: string;
  shortLabel: string;
  description: string;
}

export const SUBJECT_OPTIONS: SubjectOption[] = [
  { id: "auto", label: "Auto-detect", shortLabel: "Auto", description: "Detect topic automatically" },
  { id: "math", label: "Mathematics", shortLabel: "Maths", description: "Algebra, geometry, calculus & word problems" },
  { id: "reasoning", label: "Reasoning", shortLabel: "Reasoning", description: "Logic puzzles, sequences & aptitude" },
  { id: "programming", label: "Programming", shortLabel: "Coding", description: "Python, Java, C/C++, JS & debugging" },
  { id: "general", label: "World & General", shortLabel: "World", description: "Any question in the world with complete explanations" },
];

export const SUBJECT_META: Record<
  ResolvedSubject,
  {
    label: string;
    accentText: string;
    accentBg: string;
    accentBorder: string;
  }
> = {
  math: {
    label: "Mathematics",
    accentText: "text-emerald-700 dark:text-emerald-400",
    accentBg: "bg-emerald-50 dark:bg-emerald-950/50",
    accentBorder: "border-emerald-200 dark:border-emerald-800/70",
  },
  reasoning: {
    label: "Reasoning",
    accentText: "text-amber-700 dark:text-amber-400",
    accentBg: "bg-amber-50 dark:bg-amber-950/50",
    accentBorder: "border-amber-200 dark:border-amber-800/70",
  },
  programming: {
    label: "Programming",
    accentText: "text-violet-700 dark:text-violet-400",
    accentBg: "bg-violet-50 dark:bg-violet-950/50",
    accentBorder: "border-violet-200 dark:border-violet-800/70",
  },
  general: {
    label: "General Learning",
    accentText: "text-blue-700 dark:text-blue-400",
    accentBg: "bg-blue-50 dark:bg-blue-950/50",
    accentBorder: "border-blue-200 dark:border-blue-800/70",
  },
};

export interface ExamplePromptGroup {
  subject: Exclude<SubjectType, "auto" | "general">;
  heading: string;
  subtitle: string;
  items: Array<{
    title: string;
    prompt: string;
    tag: string;
    languageHint?: string;
  }>;
}

export const EXAMPLE_PROMPT_GROUPS: ExamplePromptGroup[] = [
  {
    subject: "math",
    heading: "Mathematics",
    subtitle: "Equations, calculus, probability & word problems",
    items: [
      {
        title: "Quadratic equation step by step",
        prompt: "Solve 2x² - 7x + 3 = 0 by factoring and verify both roots.",
        tag: "Algebra",
      },
      {
        title: "Boat & stream word problem",
        prompt: "A boat goes 24 km upstream in 4 hours and returns downstream in 3 hours. Find the boat's speed in still water and the stream speed.",
        tag: "Word Problem",
      },
      {
        title: "Derivative with chain rule",
        prompt: "Find the derivative of f(x) = ln(3x² + 5) and explain why the chain rule applies here.",
        tag: "Calculus",
      },
    ],
  },
  {
    subject: "reasoning",
    heading: "Logical Reasoning",
    subtitle: "Sequences, seating puzzles, syllogisms & aptitude",
    items: [
      {
        title: "Find the missing number pattern",
        prompt: "What comes next in the sequence 3, 8, 18, 35, 61, ? Explain the difference pattern clearly.",
        tag: "Number Series",
      },
      {
        title: "Circular seating puzzle",
        prompt: "Five friends A, B, C, D, and E sit around a circle facing inward. A is second to the left of B, and C sits immediately next to neither A nor B. Who sits opposite D?",
        tag: "Logic Puzzle",
      },
      {
        title: "Ratio & mixture aptitude",
        prompt: "A 40-liter milk-water mixture has 25% water. How many liters of pure milk must be added so the water becomes 20%?",
        tag: "Aptitude",
      },
    ],
  },
  {
    subject: "programming",
    heading: "Programming",
    subtitle: "Python, Java, C++, JavaScript & bug explanations",
    items: [
      {
        title: "Fix an off-by-one binary search bug",
        prompt:
          "Why does this Python binary search enter an infinite loop for some inputs, and how do I fix it?\n\n```python\ndef binary_search(nums, target):\n    left, right = 0, len(nums) - 1\n    while left < right:\n        mid = (left + right) // 2\n        if nums[mid] == target:\n            return mid\n        elif nums[mid] < target:\n            left = mid\n        else:\n            right = mid - 1\n    return -1\n```",
        tag: "Python Debugging",
      },
      {
        title: "Recursion vs. iteration in Java",
        prompt: "Explain how Fibonacci works using recursion vs. dynamic programming in Java, including time and space complexity.",
        tag: "Java & Complexity",
      },
      {
        title: "Pointers in C explained gently",
        prompt: "Explain what int *p = &x; means in C, how memory addresses work, and show a small swap function example.",
        tag: "C Fundamentals",
      },
    ],
  },
];

export interface WorldExampleItem {
  title: string;
  prompt: string;
  tag: string;
}

export const WORLD_EXAMPLE_ITEMS: WorldExampleItem[] = [
  {
    title: "Why do black holes bend light and slow down time?",
    prompt: "Explain clearly how black holes bend light and cause gravitational time dilation, with intuitive examples.",
    tag: "Physics & Space",
  },
  {
    title: "How does inflation happen and affect everyday prices?",
    prompt: "What causes inflation in an economy, and how do central banks try to control it? Explain step by step.",
    tag: "Economics",
  },
  {
    title: "How do vaccines train the human immune system?",
    prompt: "Explain how vaccines teach the immune system to recognize and fight viruses safely.",
    tag: "Biology & Health Science",
  },
  {
    title: "How did the printing press reshape human history?",
    prompt: "Why was Gutenberg's printing press a turning point for science, literacy, and society?",
    tag: "World History",
  },
];

