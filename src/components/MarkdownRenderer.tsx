import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy, Terminal } from "lucide-react";
import { ErrorBoundary } from "./ErrorBoundary.tsx";

interface MarkdownRendererProps {
  content: string;
}

function isSafeUrl(href?: string): boolean {
  if (!href) return false;
  try {
    const parsed = new URL(href, "https://apnamentor.local");
    return parsed.protocol === "http:" || parsed.protocol === "https:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

function extractTextContent(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextContent).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextContent(node.props.children);
  }
  return "";
}

/**
 * Normalizes \( ... \) and \[ ... \] LaTeX delimiters outside fenced code blocks
 * into $...$ and $$...$$ for reliable remark-math parsing.
 */
function normalizeMathDelimiters(markdown: string): string {
  const safeText = typeof markdown === "string" ? markdown : String(markdown ?? "");
  const parts = safeText.split(/(```[\s\S]*?```)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part;
      return part
        .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => `\n$$\n${inner.trim()}\n$$\n`)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => `$${inner.trim()}$`);
    })
    .join("");
}

interface CodeBlockWrapperProps {
  language: string;
  rawCode: string;
  children: React.ReactNode;
}

function CodeBlockWrapper({ language, rawCode, children }: CodeBlockWrapperProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 seekho-code-block shadow-xs">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900/95 border-b border-slate-800 text-xs text-slate-300">
        <div className="flex items-center gap-2 font-mono">
          <Terminal className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          <span className="lowercase">{language || "code"}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Code copied" : "Copy code snippet"}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4 text-[13.5px] leading-relaxed font-mono">{children}</div>
    </div>
  );
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const normalized = normalizeMathDelimiters(content);

  return (
    <ErrorBoundary
      compact
      fallbackTitle="Showing plain text explanation"
      fallbackText={content}
    >
      <div className="seekho-prose text-[15.5px] text-slate-800 dark:text-slate-100 dark:tracking-[0.008em]">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[
            [rehypeKatex, { strict: false, throwOnError: false, errorColor: "#ef4444" }],
            [rehypeHighlight, { detect: true, ignoreMissing: true }],
          ]}
          components={{
            a: ({ href, children }) => {
              if (!isSafeUrl(href)) {
                return <span className="underline decoration-dotted">{children}</span>;
              }
              return (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300"
                >
                  {children}
                </a>
              );
            },
            pre: ({ children }) => {
              const childArray = React.Children.toArray(children);
              const first = childArray[0];
              let language = "code";
              let rawCode = "";

              if (React.isValidElement<{ className?: string; children?: React.ReactNode }>(first)) {
                const className = first.props?.className || "";
                const match = /language-([\w+-]+)/.exec(className);
                if (match) language = match[1];
                rawCode = extractTextContent(first.props?.children).replace(/\n$/, "");
              } else {
                rawCode = extractTextContent(children).replace(/\n$/, "");
              }

              return (
                <CodeBlockWrapper language={language} rawCode={rawCode}>
                  <pre className="m-0 bg-transparent p-0">{children}</pre>
                </CodeBlockWrapper>
              );
            },
            code: ({ className, children, ...rest }) => {
              const isBlock = Boolean(className && /language-|hljs/.test(className));
              if (isBlock) {
                return (
                  <code className={className} {...rest}>
                    {children}
                  </code>
                );
              }
              return (
                <code
                  className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-[0.88em] border border-slate-200/80 dark:border-slate-700/80"
                  {...rest}
                >
                  {children}
                </code>
              );
            },
          }}
        >
          {normalized}
        </ReactMarkdown>
      </div>
    </ErrorBoundary>
  );
}
