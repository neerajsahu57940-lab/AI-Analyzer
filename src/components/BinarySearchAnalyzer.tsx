import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpenText,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  SearchCode,
  Sparkles,
} from "lucide-react";

interface BinarySearchAnalyzerProps {
  onBackHome: () => void;
  onPracticeWithTutor: (prompt: string) => void;
}

interface SearchStep {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  windowSize: number;
  nextWindowSize: number;
  comparison: "equal" | "less" | "greater";
  nextLow: number;
  nextHigh: number;
  eliminatedRange: string;
  explanation: string;
  detailedReason: string;
}

interface SearchTrace {
  valid: boolean;
  error?: string;
  unsorted?: boolean;
  array: number[];
  target: number | null;
  initialLow: number;
  initialHigh: number;
  finalLow: number;
  finalHigh: number;
  steps: SearchStep[];
  foundIndex: number;
  inspectedCount: number;
  maxComparisons: number;
  insertionIndex: number;
}

function parseArrayInput(raw: string): { values: number[]; error?: string } {
  const cleaned = raw.replace(/^[\s\[]+|[\s\]]+$/g, "").trim();
  if (!cleaned) {
    return { values: [], error: "Enter at least one number for the sorted array." };
  }
  const tokens = cleaned.split(/[\s,;]+/).filter(Boolean);
  if (tokens.length > 100) {
    return { values: [], error: "Please enter 100 or fewer elements so every index stays readable." };
  }
  const values: number[] = [];
  for (const token of tokens) {
    const num = Number(token);
    if (!Number.isFinite(num)) {
      return { values: [], error: `"${token}" is not a valid number.` };
    }
    values.push(num);
  }
  return { values };
}

function computeBinarySearch(rawArray: string, rawTarget: string): SearchTrace {
  const parsed = parseArrayInput(rawArray);
  if (parsed.error) {
    return {
      valid: false,
      error: parsed.error,
      array: [],
      target: null,
      initialLow: 0,
      initialHigh: -1,
      finalLow: 0,
      finalHigh: -1,
      steps: [],
      foundIndex: -1,
      inspectedCount: 0,
      maxComparisons: 0,
      insertionIndex: 0,
    };
  }

  const targetTrimmed = rawTarget.trim();
  const target = Number(targetTrimmed);
  if (!targetTrimmed || !Number.isFinite(target)) {
    return {
      valid: false,
      error: "Enter a valid numeric target element.",
      array: parsed.values,
      target: null,
      initialLow: 0,
      initialHigh: parsed.values.length - 1,
      finalLow: 0,
      finalHigh: parsed.values.length - 1,
      steps: [],
      foundIndex: -1,
      inspectedCount: 0,
      maxComparisons: 0,
      insertionIndex: 0,
    };
  }

  const arr = parsed.values;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < arr[i - 1]) {
      return {
        valid: false,
        unsorted: true,
        error: `Array must be sorted in ascending order for Binary Search (${arr[i - 1]} appears before ${arr[i]}).`,
        array: arr,
        target,
        initialLow: 0,
        initialHigh: arr.length - 1,
        finalLow: 0,
        finalHigh: arr.length - 1,
        steps: [],
        foundIndex: -1,
        inspectedCount: 0,
        maxComparisons: 0,
        insertionIndex: 0,
      };
    }
  }

  const initialLow = 0;
  const initialHigh = arr.length - 1;
  let low = initialLow;
  let high = initialHigh;
  const steps: SearchStep[] = [];
  let foundIndex = -1;
  let iteration = 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midValue = arr[mid];
    const windowSize = high - low + 1;

    if (midValue === target) {
      steps.push({
        iteration,
        low,
        high,
        mid,
        midValue,
        windowSize,
        nextWindowSize: 1,
        comparison: "equal",
        nextLow: low,
        nextHigh: high,
        eliminatedRange: "none (target matched)",
        explanation: `arr[${mid}] = ${midValue} equals target ${target}. Target found at index ${mid}.`,
        detailedReason: `Because the middle value arr[${mid}] = ${midValue} matches our target ${target} exactly, we do not need to search the remaining ${windowSize - 1} candidate ${windowSize - 1 === 1 ? "element" : "elements"}. Binary Search immediately returns index ${mid}.`,
      });
      foundIndex = mid;
      break;
    } else if (midValue < target) {
      const nextLow = mid + 1;
      const nextWindowSize = Math.max(0, high - nextLow + 1);
      const discardedCount = mid - low + 1;
      steps.push({
        iteration,
        low,
        high,
        mid,
        midValue,
        windowSize,
        nextWindowSize,
        comparison: "less",
        nextLow,
        nextHigh: high,
        eliminatedRange: low === mid ? `index ${mid}` : `indices ${low}..${mid}`,
        explanation: `arr[${mid}] = ${midValue} is less than ${target}, so discard indices ${low}..${mid} and set low = mid + 1 = ${nextLow} (high stays ${high}).`,
        detailedReason: `Since the array is sorted in ascending order and arr[${mid}] = ${midValue} is strictly smaller than ${target}, every element from index ${low} up to index ${mid} is at most ${midValue} and cannot equal ${target}. We safely discard those ${discardedCount} ${discardedCount === 1 ? "element" : "elements"} on the left and move low to mid + 1 = ${nextLow}, shrinking the active window from ${windowSize} down to ${nextWindowSize} ${nextWindowSize === 1 ? "element" : "elements"}.`,
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      const nextWindowSize = Math.max(0, nextHigh - low + 1);
      const discardedCount = high - mid + 1;
      steps.push({
        iteration,
        low,
        high,
        mid,
        midValue,
        windowSize,
        nextWindowSize,
        comparison: "greater",
        nextLow: low,
        nextHigh,
        eliminatedRange: mid === high ? `index ${mid}` : `indices ${mid}..${high}`,
        explanation: `arr[${mid}] = ${midValue} is greater than ${target}, so discard indices ${mid}..${high} and set high = mid - 1 = ${nextHigh} (low stays ${low}).`,
        detailedReason: `Since the array is sorted in ascending order and arr[${mid}] = ${midValue} is strictly larger than ${target}, every element from index ${mid} up to index ${high} is at least ${midValue} and cannot equal ${target}. We safely discard those ${discardedCount} ${discardedCount === 1 ? "element" : "elements"} on the right and move high to mid - 1 = ${nextHigh}, shrinking the active window from ${windowSize} down to ${nextWindowSize} ${nextWindowSize === 1 ? "element" : "elements"}.`,
      });
      high = nextHigh;
    }

    iteration++;
  }

  return {
    valid: true,
    array: arr,
    target,
    initialLow,
    initialHigh,
    finalLow: low,
    finalHigh: high,
    steps,
    foundIndex,
    inspectedCount: steps.length,
    maxComparisons: Math.max(1, Math.ceil(Math.log2(arr.length + 1))),
    insertionIndex: low,
  };
}

function formatWindowSlice(arr: number[], low: number, high: number): string {
  if (low > high) return "[] (empty)";
  const len = high - low + 1;
  if (len <= 10) {
    return `[${arr.slice(low, high + 1).join(", ")}]`;
  }
  return `[${arr[low]}, ${arr[low + 1]}, ..., ${arr[high - 1]}, ${arr[high]}] (${len} items)`;
}

export function BinarySearchAnalyzer({
  onBackHome,
  onPracticeWithTutor,
}: BinarySearchAnalyzerProps) {
  const [arrayInput, setArrayInput] = useState("[3, 8, 12, 17, 23, 31, 38, 42, 56]");
  const [targetInput, setTargetInput] = useState("31");
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [explanationMode, setExplanationMode] = useState<"detailed" | "compact">("detailed");
  const [codeLang, setCodeLang] = useState<"python" | "javascript" | "cpp">("python");

  const trace = useMemo(
    () => computeBinarySearch(arrayInput, targetInput),
    [arrayInput, targetInput]
  );

  // Reset playback when input changes
  useEffect(() => {
    setActiveStepIdx(0);
    setIsPlaying(false);
  }, [arrayInput, targetInput]);

  // Step playback timer
  useEffect(() => {
    if (!isPlaying || !trace.valid || trace.steps.length === 0) return;
    if (activeStepIdx >= trace.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setActiveStepIdx((prev) => Math.min(trace.steps.length - 1, prev + 1));
    }, 1250);
    return () => clearTimeout(timer);
  }, [isPlaying, activeStepIdx, trace]);

  const handleSortArray = () => {
    const parsed = parseArrayInput(arrayInput);
    if (parsed.values.length > 0) {
      const sorted = [...parsed.values].sort((a, b) => a - b);
      setArrayInput(`[${sorted.join(", ")}]`);
    }
  };

  const applyPreset = (arrText: string, tgtText: string) => {
    setArrayInput(arrText);
    setTargetInput(tgtText);
  };

  const buildMarkdownSummary = (): string => {
    if (!trace.valid) return "";
    const iterLines = trace.steps
      .map((s) =>
        explanationMode === "detailed"
          ? `#### Iteration ${s.iteration} (Window: indices ${s.low}..${s.high}, ${s.windowSize} elements)\n- **Midpoint formula**: \`mid = floor((${s.low} + ${s.high}) / 2) = ${s.mid}\` → \`arr[${s.mid}] = ${s.midValue}\`\n- **Comparison & update**: ${s.detailedReason}`
          : `- **Iteration ${s.iteration}**: \`low = ${s.low}\`, \`high = ${s.high}\` → \`mid = ${s.mid}\` (\`arr[${s.mid}] = ${s.midValue}\`). ${s.explanation}`
      )
      .join("\n\n");

    const finalLine =
      trace.foundIndex !== -1
        ? `Target \`${trace.target}\` is found at **index ${trace.foundIndex}** (\`arr[${trace.foundIndex}] = ${trace.target}\`).`
        : `Target \`${trace.target}\` is **not present** in the array (loop ended with \`low = ${trace.finalLow} > high = ${trace.finalHigh}\`, returning \`-1\`; sorted insertion index would be \`${trace.insertionIndex}\`).`;

    if (explanationMode === "compact") {
      return `### Binary Search Trace
Array: \`[${trace.array.join(", ")}]\` | Target: \`${trace.target}\`

1. **Initial values of \`low\` and \`high\`**: \`low = ${trace.initialLow}\`, \`high = ${trace.initialHigh}\`
2. **\`mid\` index & element in every iteration**:
${trace.steps.map((s) => `   - Iteration ${s.iteration}: \`mid = ${s.mid}\`, \`arr[${s.mid}] = ${s.midValue}\``).join("\n")}
3. **How \`low\` or \`high\` changes after each comparison**:
${trace.steps.map((s) => `- **Iteration ${s.iteration}**: ${s.explanation}`).join("\n")}
4. **Final index where target is found**: ${finalLine}
5. **Number of middle elements inspected**: **${trace.inspectedCount}**`;
    }

    return `### Detailed Binary Search Explanation
Array (length ${trace.array.length}): \`[${trace.array.join(", ")}]\` | Target: \`${trace.target}\`

#### 1. Initial Setup & Why Binary Search Works
Because the array is sorted in ascending order, we begin with \`low = ${trace.initialLow}\` (first index) and \`high = ${trace.initialHigh}\` (last index, \`n - 1\`), covering all \`${trace.array.length}\` elements.

#### 2 & 3. Iteration-by-Iteration Walkthrough
${iterLines}

#### 4. Final Result & Loop Termination
${finalLine}

#### 5. Middle Elements Inspected & Efficiency
- **Middle elements inspected**: **${trace.inspectedCount}** (sequence: ${trace.steps.map((s) => `\`arr[${s.mid}] = ${s.midValue}\``).join(" → ")})
- **Time Complexity**: \`O(log n)\` — worst-case for \`n = ${trace.array.length}\` is \`${trace.maxComparisons}\` comparisons (this run used \`${trace.inspectedCount}\`), avoiding inspecting \`${trace.array.length - trace.inspectedCount}\` elements.
- **Space Complexity**: \`O(1)\` auxiliary space using only \`low\`, \`high\`, and \`mid\`.`;
  };

  const handleCopySummary = async () => {
    const md = buildMarkdownSummary();
    if (!md) return;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleAskTutor = () => {
    if (!trace.valid) return;
    const prompt = `Consider the following sorted array:
[${trace.array.join(", ")}]
Your target element is:
${trace.target}
Your task:
Explain how Binary Search locates the target.
Include:
1. The initial values of low and high.
2. The mid index and corresponding array element in every iteration.
3. How low or high changes after each comparison.
4. The final index at which the target is found.
5. The number of middle elements inspected.`;
    onPracticeWithTutor(prompt);
  };

  const safeStepIdx =
    trace.steps.length > 0 ? Math.min(activeStepIdx, trace.steps.length - 1) : 0;
  const currentStep =
    trace.valid && trace.steps.length > 0 ? trace.steps[safeStepIdx] : null;

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Breadcrumb / Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Back to Apna Mentor home"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-700 dark:text-violet-400">
                <SearchCode className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Binary Search Analyzer
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Test any sorted array and target element with step-by-step pointer tracing
                </p>
              </div>
            </div>
          </div>

          {trace.valid && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
              >
                  {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied Explanation</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{explanationMode === "detailed" ? "Copy Detailed Breakdown" : "Copy 5-Point Trace"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleAskTutor}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Practice with AI Hint</span>
              </button>
            </div>
          )}
        </div>

        {/* Input Controls */}
        <section
          aria-label="Binary search inputs"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <label className="md:col-span-3 space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sorted Array Elements (comma or space separated)
              </span>
              <input
                type="text"
                value={arrayInput}
                onChange={(e) => setArrayInput(e.target.value)}
                placeholder="[3, 8, 12, 17, 23, 31, 38, 42, 56]"
                aria-label="Sorted array elements"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Target Element
              </span>
              <input
                type="text"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="31"
                aria-label="Target element"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Quick presets:</span>
            <button
              type="button"
              onClick={() => applyPreset("[3, 8, 12, 17, 23, 31, 38, 42, 56]", "31")}
              className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors"
            >
              Default ([3..56], target 31)
            </button>
            <button
              type="button"
              onClick={() => applyPreset("[5, 10, 15, 20, 25, 30, 35]", "18")}
              className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors"
            >
              Not Found (target 18)
            </button>
            <button
              type="button"
              onClick={() => applyPreset("[2, 4, 6, 8, 10, 12, 14, 16]", "2")}
              className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors"
            >
              First Element (target 2)
            </button>
          </div>

          {trace.error && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900 dark:text-amber-200"
            >
              <span>{trace.error}</span>
              {trace.unsorted && (
                <button
                  type="button"
                  onClick={handleSortArray}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap"
                >
                  Sort Array Ascending
                </button>
              )}
            </div>
          )}
        </section>

        {/* Interactive Visualizer Stage + 5-Point Structured Explanation */}
        {trace.valid && currentStep && (
          <>
            {/* Interactive Array Stage */}
            <section
              aria-label="Interactive array visualization"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Iteration {currentStep.iteration} of {trace.steps.length}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    low = {currentStep.low} · high = {currentStep.high} · mid = ⌊({currentStep.low} + {currentStep.high}) / 2⌋ = {currentStep.mid} · arr[{currentStep.mid}] = {currentStep.midValue}
                  </p>
                </div>

                {/* Playback Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStepIdx(0);
                    }}
                    aria-label="Reset to iteration 1"
                    title="Reset"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStepIdx((i) => Math.max(0, Math.min(i, trace.steps.length - 1) - 1));
                    }}
                    disabled={safeStepIdx === 0}
                    aria-label="Previous iteration"
                    title="Previous step"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (safeStepIdx >= trace.steps.length - 1) {
                        setActiveStepIdx(0);
                      }
                      setIsPlaying((p) => !p);
                    }}
                    aria-label={isPlaying ? "Pause step playback" : "Play step playback"}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStepIdx((i) => Math.min(trace.steps.length - 1, i + 1));
                    }}
                    disabled={safeStepIdx >= trace.steps.length - 1}
                    aria-label="Next iteration"
                    title="Next step"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Array Cells */}
              <div className="overflow-x-auto pb-2">
                <div className="inline-flex items-stretch gap-2.5 min-w-full pt-1">
                  {trace.array.map((val, idx) => {
                    const inWindow = idx >= currentStep.low && idx <= currentStep.high;
                    const isMid = idx === currentStep.mid;
                    const isFound = isMid && currentStep.comparison === "equal";
                    const isLow = idx === currentStep.low;
                    const isHigh = idx === currentStep.high;

                    const pointers: string[] = [];
                    if (isLow) pointers.push("low");
                    if (isMid) pointers.push("mid");
                    if (isHigh) pointers.push("high");

                    return (
                      <div key={`${idx}-${val}`} className="flex flex-col items-center gap-1.5 min-w-[54px]">
                        <div className="h-5 text-[11px] font-mono font-semibold text-center whitespace-nowrap">
                          {pointers.length > 0 ? (
                            <span
                              className={
                                isFound
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : isMid
                                  ? "text-blue-700 dark:text-blue-400"
                                  : "text-amber-700 dark:text-amber-400"
                              }
                            >
                              {pointers.join("/")}
                            </span>
                          ) : (
                            <span className="text-transparent select-none">.</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const matchIdx = trace.steps.findIndex((s) => s.mid === idx);
                            if (matchIdx !== -1) {
                              setIsPlaying(false);
                              setActiveStepIdx(matchIdx);
                            }
                          }}
                          className={`w-14 h-14 rounded-xl border font-mono text-base font-semibold tabular-nums flex items-center justify-center transition-all ${
                            isFound
                              ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                              : isMid
                              ? "bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-800 dark:text-blue-200 ring-2 ring-blue-500/20"
                              : inWindow
                              ? "bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100"
                              : "bg-slate-50/40 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 text-slate-400 dark:text-slate-600 opacity-50"
                          }`}
                        >
                          {val}
                        </button>

                        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          [{idx}]
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Current Step Callout */}
              <div
                className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                  currentStep.comparison === "equal"
                    ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                    : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                }`}
              >
                <span className="font-semibold">Step {currentStep.iteration}: </span>
                {currentStep.explanation}
              </div>
            </section>

            {/* Complete 5-Point Binary Search Breakdown + Detailed Explanation */}
            <section
              aria-label="5-point binary search explanation"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-6"
            >
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Complete 5-Point Binary Search Breakdown
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Deterministic trace for array length {trace.array.length} searching for target {trace.target}
                  </p>
                </div>

                {/* Detailed vs Compact view switcher */}
                <div
                  role="tablist"
                  aria-label="Breakdown explanation depth"
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={explanationMode === "detailed"}
                    onClick={() => setExplanationMode("detailed")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      explanationMode === "detailed"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    <BookOpenText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Detailed Explanation</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={explanationMode === "compact"}
                    onClick={() => setExplanationMode("compact")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      explanationMode === "compact"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Compact Summary</span>
                  </button>
                </div>
              </div>

              <div className="space-y-6 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {/* 1. Initial values */}
                <div className="space-y-2">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    1. Initial values of <code className="font-mono">low</code> and <code className="font-mono">high</code>
                  </h3>
                  <p>
                    Since the array has <span className="font-mono tabular-nums font-semibold">{trace.array.length}</span> elements (0-indexed from{" "}
                    <code className="font-mono">0</code> to <code className="font-mono">{trace.initialHigh}</code>):{" "}
                    <code className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                      low = {trace.initialLow}
                    </code>{" "}
                    and{" "}
                    <code className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                      high = {trace.initialHigh}
                    </code>
                    .
                  </p>
                  {explanationMode === "detailed" && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 p-3.5 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 space-y-1.5">
                      <p>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">Why this works:</span>{" "}
                        Because the array is sorted in ascending order, any comparison at a middle index lets us rule out an entire half of the remaining elements at once instead of checking them one by one.
                      </p>
                      <p>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">Midpoint rule:</span>{" "}
                        In each iteration (while <code className="font-mono">low &lt;= high</code>), we calculate{" "}
                        <code className="font-mono">mid = ⌊(low + high) / 2⌋</code> (or overflow-safe{" "}
                        <code className="font-mono">low + ⌊(high - low) / 2⌋</code>) to inspect the center of the active range{" "}
                        <code className="font-mono">[{trace.initialLow}..{trace.initialHigh}]</code>.
                      </p>
                    </div>
                  )}
                </div>

                {/* 2. Mid index & array element in every iteration */}
                <div className="space-y-2">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    2. <code className="font-mono">mid</code> index and corresponding array element in every iteration
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm tabular-nums font-mono">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                          <th className="py-2.5 px-3 font-semibold">Iteration</th>
                          <th className="py-2.5 px-3 font-semibold">low</th>
                          <th className="py-2.5 px-3 font-semibold">high</th>
                          <th className="py-2.5 px-3 font-semibold">mid</th>
                          <th className="py-2.5 px-3 font-semibold">arr[mid]</th>
                          <th className="py-2.5 px-3 font-semibold">Comparison vs {trace.target}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {trace.steps.map((s, i) => (
                          <tr
                            key={s.iteration}
                            onClick={() => {
                              setIsPlaying(false);
                              setActiveStepIdx(i);
                            }}
                            className={`cursor-pointer transition-colors ${
                              i === safeStepIdx
                                ? "bg-blue-50/80 dark:bg-blue-950/40"
                                : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            }`}
                          >
                            <td className="py-2.5 px-3 font-semibold">{s.iteration}</td>
                            <td className="py-2.5 px-3">{s.low}</td>
                            <td className="py-2.5 px-3">{s.high}</td>
                            <td className="py-2.5 px-3 font-semibold text-blue-700 dark:text-blue-400">
                              {s.mid}
                            </td>
                            <td className="py-2.5 px-3 font-semibold">{s.midValue}</td>
                            <td className="py-2.5 px-3 font-sans">
                              {s.comparison === "equal" ? (
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  Equal (Match found)
                                </span>
                              ) : s.comparison === "less" ? (
                                <span>
                                  {s.midValue} &lt; {trace.target} → move right
                                </span>
                              ) : (
                                <span>
                                  {s.midValue} &gt; {trace.target} → move left
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. How low or high changes after each comparison */}
                <div className="space-y-3">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    3. How <code className="font-mono">low</code> or <code className="font-mono">high</code> changes after each comparison
                  </h3>

                  {explanationMode === "detailed" ? (
                    <div className="space-y-3">
                      {trace.steps.map((s, i) => {
                        const isSelected = i === safeStepIdx;
                        return (
                          <div
                            key={s.iteration}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              setIsPlaying(false);
                              setActiveStepIdx(i);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setIsPlaying(false);
                                setActiveStepIdx(i);
                              }
                            }}
                            className={`cursor-pointer rounded-xl border p-4 space-y-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                              isSelected
                                ? "bg-blue-50/60 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800"
                                : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                                Iteration {s.iteration}: Active range{" "}
                                <code className="font-mono text-xs bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                                  [{s.low}..{s.high}]
                                </code>{" "}
                                ({s.windowSize} {s.windowSize === 1 ? "element" : "elements"})
                              </span>
                              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                {formatWindowSlice(trace.array, s.low, s.high)}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono bg-white dark:bg-slate-900/90 rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5">
                              <div>
                                <span className="text-slate-500 dark:text-slate-400">Midpoint: </span>
                                <span className="font-semibold text-blue-700 dark:text-blue-400">
                                  ⌊({s.low} + {s.high}) / 2⌋ = {s.mid}
                                </span>
                                <span className="text-slate-600 dark:text-slate-300">
                                  {" "}→ arr[{s.mid}] = {s.midValue}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 dark:text-slate-400">Pointer update: </span>
                                {s.comparison === "equal" ? (
                                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                    Stop — match at index {s.mid}
                                  </span>
                                ) : s.comparison === "less" ? (
                                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                                    low: {s.low} → {s.nextLow}, high stays {s.high}
                                  </span>
                                ) : (
                                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                                    low stays {s.low}, high: {s.high} → {s.nextHigh}
                                  </span>
                                )}
                              </div>
                            </div>

                            <p className="text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                              {s.detailedReason}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <ol className="list-decimal pl-5 space-y-1.5">
                      {trace.steps.map((s) => (
                        <li key={s.iteration}>
                          <span className="font-semibold">Iteration {s.iteration}:</span> {s.explanation}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                {/* 4 & 5 Summary Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      4. Final index where target is found
                    </h3>
                    {trace.foundIndex !== -1 ? (
                      <>
                        <p className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          Index {trace.foundIndex} (arr[{trace.foundIndex}] = {trace.target})
                        </p>
                        {explanationMode === "detailed" && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Verified at iteration {trace.inspectedCount}: <code className="font-mono">arr[{trace.foundIndex}]</code> equals{" "}
                            <code className="font-mono">{trace.target}</code>.{" "}
                            {trace.array.filter((v) => v === trace.target).length > 1
                              ? "Note: this array contains duplicate matches; standard Binary Search returns the first middle index encountered."
                              : "Search stops immediately upon finding the match."}
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="font-mono text-base font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                          Not found (-1) — loop ended with low = {trace.finalLow} &gt; high = {trace.finalHigh}
                        </p>
                        {explanationMode === "detailed" && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Once <code className="font-mono">low</code> crosses <code className="font-mono">high</code>, no elements remain in the search window, proving{" "}
                            <code className="font-mono">{trace.target}</code> is absent. (If inserted in sorted order, it would belong at index{" "}
                            <code className="font-mono">{trace.insertionIndex}</code>.)
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      5. Number of middle elements inspected
                    </h3>
                    <p className="font-mono text-base font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                      {trace.inspectedCount} middle{" "}
                      {trace.inspectedCount === 1 ? "element" : "elements"} inspected (indices{" "}
                      {trace.steps.map((s) => s.mid).join(" → ")})
                    </p>
                    {explanationMode === "detailed" && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Values checked:{" "}
                        <span className="font-mono">
                          {trace.steps.map((s) => `${s.midValue}`).join(" → ")}
                        </span>
                        . Out of {trace.array.length} total elements, Binary Search skipped{" "}
                        <span className="font-semibold">{trace.array.length - trace.inspectedCount}</span> elements!
                      </p>
                    )}
                  </div>
                </div>

                {/* Complexity & Reference Implementation (Detailed mode) */}
                {explanationMode === "detailed" && (
                  <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          Time Complexity: <code className="font-mono text-blue-700 dark:text-blue-400">O(log n)</code>
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          Each comparison halves the remaining search interval. For{" "}
                          <code className="font-mono">n = {trace.array.length}</code>, even the worst case takes at most{" "}
                          <code className="font-mono">⌈log₂({trace.array.length} + 1)⌉ = {trace.maxComparisons}</code>{" "}
                          comparisons (this search took <span className="font-semibold">{trace.inspectedCount}</span>), compared to up to{" "}
                          <span className="font-semibold">{trace.array.length}</span> checks in Linear Search.
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                        <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          Space Complexity: <code className="font-mono text-emerald-700 dark:text-emerald-400">O(1)</code>
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          The iterative implementation updates only three integer variables (<code className="font-mono">low</code>,{" "}
                          <code className="font-mono">high</code>, <code className="font-mono">mid</code>) in place—no extra array copies or recursion stack frames are allocated.
                        </p>
                      </div>
                    </div>

                    {/* Reference Code Card */}
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs">
                        <div className="flex items-center gap-2 font-medium text-slate-200">
                          <Code2 className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
                          <span>Reference Iterative Implementation</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {(["python", "javascript", "cpp"] as const).map((lang) => (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => setCodeLang(lang)}
                              className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition-colors ${
                                codeLang === lang
                                  ? "bg-blue-600 text-white"
                                  : "text-slate-400 hover:text-white hover:bg-slate-800"
                              }`}
                            >
                              {lang === "cpp" ? "C++" : lang === "python" ? "Python" : "JavaScript"}
                            </button>
                          ))}
                        </div>
                      </div>
                      <pre className="p-4 overflow-x-auto text-xs sm:text-[13px] font-mono leading-relaxed text-slate-200">
                        {codeLang === "python"
                          ? `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid          # Target found
        elif arr[mid] < target:
            low = mid + 1       # Discard left half
        else:
            high = mid - 1      # Discard right half
    return -1                   # Target not present`
                          : codeLang === "javascript"
                          ? `function binarySearch(arr, target) {
  let low = 0, high = arr.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid; // Target found
    if (arr[mid] < target) {
      low = mid + 1;                     // Discard left half
    } else {
      high = mid - 1;                    // Discard right half
    }
  }
  return -1;                             // Target not present
}`
                          : `int binarySearch(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid; // Target found
        if (arr[mid] < target) low = mid + 1;  // Discard left half
        else high = mid - 1;                   // Discard right half
    }
    return -1; // Target not present
}`}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
