import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  BookOpen,
  Compass,
  Globe,
  GraduationCap,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  X,
} from "lucide-react";
import {
  LANGUAGE_OPTIONS,
  LEVEL_OPTIONS,
  SUBJECT_OPTIONS,
} from "../constants/learningOptions.ts";
import type { ImageAttachment, LearnerLevel, SubjectType, TutorMode } from "../types/learning.ts";

interface QuestionComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (image?: ImageAttachment) => void;
  subject: SubjectType;
  onSubjectChange: (subject: SubjectType) => void;
  language: string;
  onLanguageChange: (language: string) => void;
  level: LearnerLevel;
  onLevelChange: (level: LearnerLevel) => void;
  tutorMode: TutorMode;
  onTutorModeChange: (mode: TutorMode) => void;
  isLoading: boolean;
  placeholder?: string;
  variant?: "hero" | "inline";
  submitLabel?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MAX_CHARS = 4000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

export function QuestionComposer({
  value,
  onChange,
  onSubmit,
  subject,
  onSubjectChange,
  language,
  onLanguageChange,
  level,
  onLevelChange,
  tutorMode,
  onTutorModeChange,
  isLoading,
  placeholder = "Paste a Maths, Reasoning, or Coding problem to get a guiding hint first...",
  variant = "hero",
  submitLabel,
}: QuestionComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [attachment, setAttachment] = useState<ImageAttachment | undefined>(undefined);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxH = variant === "hero" ? 220 : 160;
    el.style.height = `${Math.min(el.scrollHeight, maxH)}px`;
  }, [value, variant]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttachmentError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_MIME.has(file.type)) {
      setAttachmentError("Please upload a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setAttachmentError("Image must be smaller than 4 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      if (commaIndex === -1) {
        setAttachmentError("Could not read this image file.");
        return;
      }
      const base64Data = result.slice(commaIndex + 1);
      setAttachment({
        mimeType: file.type as ImageAttachment["mimeType"],
        data: base64Data,
        previewUrl: result,
        name: file.name,
      });
    };
    reader.onerror = () => {
      setAttachmentError("Failed to read the selected image.");
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    const recognition = new Ctor();
    const matchedLang = LANGUAGE_OPTIONS.find((l) => l.code === language);
    recognition.lang = matchedLang?.speechLocale || "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (transcript.trim()) {
        onChange(value ? `${value.trimEnd()} ${transcript.trim()}` : transcript.trim());
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isLoading) return;
    if (!value.trim() && !attachment) return;
    const currentAttachment = attachment;
    setAttachment(undefined);
    setAttachmentError(null);
    onSubmit(currentAttachment);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSubmit = !isLoading && (value.trim().length > 0 || Boolean(attachment));
  const resolvedLabel =
    submitLabel || (tutorMode === "hint_first" ? "Get First Hint" : "Explain Completely");

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/90 shadow-sm focus-within:border-blue-500 dark:focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/15 transition-all"
    >
      {/* Attached image preview */}
      {attachment && (
        <div className="px-4 pt-3.5 pb-1 flex items-start gap-3">
          <div className="relative inline-block">
            <img
              src={attachment.previewUrl}
              alt={attachment.name || "Uploaded problem image"}
              className="h-20 w-auto rounded-lg border border-slate-200 dark:border-slate-700 object-cover"
            />
            <button
              type="button"
              onClick={() => setAttachment(undefined)}
              aria-label="Remove attached image"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            <p className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
              {attachment.name || "Problem image"}
            </p>
            <p>Sent only to solve this question, not saved in history.</p>
          </div>
        </div>
      )}

      {attachmentError && (
        <div className="px-4 pt-3 text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {attachmentError}
        </div>
      )}

      {/* Textarea */}
      <div className="px-4 pt-3.5 pb-2">
        <textarea
          ref={textareaRef}
          rows={variant === "hero" ? 3 : 2}
          maxLength={MAX_CHARS}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Ask your learning question"
          className="w-full resize-none bg-transparent text-[15.5px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
        />
      </div>

      {/* Controls bar */}
      <div className="px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800/90 flex flex-wrap items-center justify-between gap-2.5">
        {/* Learning selectors */}
        <div className="flex flex-wrap items-center gap-2">
          <label
            title="Hint-First guides you with clues before revealing the answer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 text-xs font-medium text-blue-800 dark:text-blue-200"
          >
            <Compass className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <span className="sr-only">Tutor mode</span>
            <select
              value={tutorMode}
              onChange={(e) => onTutorModeChange(e.target.value as TutorMode)}
              aria-label="Tutor mode"
              className="bg-transparent focus:outline-none cursor-pointer pr-1"
            >
              <option value="hint_first" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                Hint-First Tutor
              </option>
              <option value="full_explanation" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                Complete Explanation
              </option>
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200">
            <BookOpen className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span className="sr-only">Subject</span>
            <select
              value={subject}
              onChange={(e) => onSubjectChange(e.target.value as SubjectType)}
              aria-label="Subject focus"
              className="bg-transparent focus:outline-none cursor-pointer pr-1"
            >
              {SUBJECT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-slate-900">
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200">
            <GraduationCap className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span className="sr-only">Learner level</span>
            <select
              value={level}
              onChange={(e) => onLevelChange(e.target.value as LearnerLevel)}
              aria-label="Learner level"
              className="bg-transparent focus:outline-none cursor-pointer pr-1"
            >
              {LEVEL_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-slate-900">
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200">
            <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span className="sr-only">Response language</span>
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              aria-label="Response language"
              className="bg-transparent focus:outline-none cursor-pointer pr-1 max-w-[125px]"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-white dark:bg-slate-900">
                  {opt.code === "auto" ? "Auto-detect" : `${opt.label} (${opt.nativeLabel})`}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Media + Submit */}
        <div className="flex items-center gap-2 ml-auto">
          {value.length > 3200 && (
            <span className="text-xs text-slate-400 tabular-nums">
              {value.length}/{MAX_CHARS}
            </span>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            aria-label="Upload an image of a math problem or code"
            title="Upload problem image (PNG, JPG, WebP up to 4 MB)"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors disabled:opacity-50"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
          </button>

          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={isLoading}
              aria-label={isListening ? "Stop voice dictation" : "Dictate question with microphone"}
              title={isListening ? "Listening... click to stop" : "Voice input (uses browser speech recognition)"}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors disabled:opacity-50 ${
                isListening
                  ? "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Mic className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            aria-label="Submit question"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <span>{variant === "hero" ? resolvedLabel : "Send"}</span>
                <ArrowUp className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
