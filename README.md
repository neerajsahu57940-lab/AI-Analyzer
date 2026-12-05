# Apna Mentor

Apna Mentor is a multilingual, Socratic AI-powered learning platform designed to help learners discover solutions in **Mathematics**, **Logical Reasoning**, and **Programming** through guiding hints first—revealing complete step-by-step explanations and final answers when the learner asks—plus a universal **Ask Any Question in the World** explorer for complete explanations on any topic.

## Who It Is For

- School and university students working through algebra, geometry, calculus, statistics, or word problems who want to build genuine problem-solving intuition.
- Learners preparing for aptitude, placement, or competitive exams.
- Beginner and intermediate programmers learning Python, Java, C, C++, or JavaScript—or debugging code logic.
- Curious learners asking any general or world-knowledge question (science, space, history, economics, technology) who want a complete, clear explanation.
- Multilingual learners who prefer explanations in their native language while preserving technical symbols, formulas, and code keywords.

## Key Features

- **Hint-First Discovery Tutor**: For problem statements, Apna Mentor starts by providing guiding clues, key concepts, and small stepping stones without spoiling the final answer. Learners can request another hint, test their own attempt, or click **Show Complete Answer & Explanation** whenever ready.
- **Ask Any Question in the World**: A dedicated universal Q&A box below Mathematics, Logical Reasoning, and Programming provides complete, structured explanations for any topic in the world.
- **Interactive Learning Actions**: One-click **Show Complete Answer & Explanation**, **Give Another Hint**, **Check My Attempt**, **Explain more simply**, **Show another method**, **Give an example**, **Practice question**, **Regenerate**, and **Verify / Report unclear**.
- **Learner-Level Adaptation**: Choose between **Beginner**, **School**, **Exam Prep**, and **Advanced** depths.
- **Multilingual Support**: Supports **Auto-detect** as well as English, Hindi, Spanish, French, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Portuguese, German, Arabic, Japanese, Korean, and Simplified Chinese. Language can be switched mid-conversation while preserving code keywords and math notation.
- **Safe Math & Code Rendering**: Renders LaTeX equations with KaTeX and syntax-highlighted code blocks with copy buttons, without executing raw HTML or untrusted scripts.
- **Guest-First Local History**: Works immediately without requiring an account. Conversations are stored locally in the browser (`localStorage`), with bookmarking, search, Markdown/JSON export, and one-click deletion.
- **Optional Multimodal & Speech Tools**:
  - Upload PNG, JPEG, or WebP images of math problems or code (validated up to 20 MB; sent only for the active request and not persisted in browser history).
  - Optional browser-native voice dictation (`SpeechRecognition`) and read-aloud (`speechSynthesis`) where supported by the user's browser.
- **Light & Dark Themes**: Accessible light and dark modes with reduced-motion support and keyboard navigation.

## Architecture & Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, `react-markdown`, `remark-math`, `rehype-katex`, `rehype-highlight`, `lucide-react`.
- **Backend**: Node.js + Express (`server.ts` & `server/aiProvider.ts`).
- **AI Provider**: Google Gemini via the `@google/genai` SDK (default model: `gemini-4-hydrogen`), abstracted inside `server/aiProvider.ts` so providers or models can be swapped cleanly via configuration.
- **Storage**: Browser `localStorage` for guest conversation history and preferences (no external database or account sign-in required).

## Security, Reliability & Privacy Design

- **Server-Side AI Routing**: All AI requests go through `POST /api/ask` on the Express server. `GEMINI_API_KEY` is read exclusively from server environment variables and is never sent to or stored in the browser.
- **No App-Level Rate Limit + Quota Resilience**: App-level IP throttling is disabled so learners are not blocked locally. Repeated questions, follow-ups, and images are served from an in-memory 24-hour TTL cache (up to 5,000 entries) with in-flight request deduplication, cooldown-aware fallback to `gemini-3.1-flash-lite`, and bounded countdown auto-retry (up to 4 attempts) in the UI.
- **Input Validation & Fault-Tolerant Rendering**: Request payloads, conversation history length, and image MIME types/sizes are validated on the server. AI Markdown and LaTeX math are rendered safely via React components (`react-markdown` + `rehype-katex` with `throwOnError: false`) wrapped in React error boundaries, without `dangerouslySetInnerHTML`.
- **No Code Execution**: Learner-submitted code is analyzed conceptually and never executed on the server.
- **Data Retention**: Conversations remain only in the user's browser and can be exported or deleted at any time from the sidebar or Settings modal. Uploaded images are transmitted solely to process the active request and are omitted from persisted browser history.

## Environment Variables

Copy `.env.example` to `.env` (or configure secrets in your hosting environment). Never commit real keys.

```env
GEMINI_API_KEY=""
APP_URL=""
AI_PROVIDER="gemini"
GEMINI_MODEL="gemini-4-hydrogen"
GEMINI_FALLBACK_MODEL="gemini-3.1-flash-lite"
```

## Local Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set `GEMINI_API_KEY` in your `.env` file.
3. Start the development server (Express + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```
4. Build for production and start:
   ```bash
   npm run build
   npm start
   ```

## Known Limitations

- **No Live Code Execution**: Apna Mentor does not run learner-submitted code in a sandbox; it inspects and explains logic statically and will not claim code was executed.
- **Local-Only History**: Because the app runs in guest mode without server-side user accounts, conversation history stays on the current browser and device unless exported.
- **AI Accuracy**: AI-generated solutions can occasionally contain mistakes on complex problems. Learners are encouraged to verify critical exam calculations or production code.
- **Browser Speech Support**: Voice dictation and read-aloud depend on browser Web Speech API availability.
