import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import AppLayout from "../components/AppLayout";

type TutorMode = "resources" | "general";
type TutorMessage = { id: string; role: "user" | "assistant"; content: string; created_at: string };
type TutorResource = { id: string; name: string; media_type: string };
type Conversation = { id: string; mode: TutorMode; title: string; created_at: string; updated_at: string; messages?: TutorMessage[]; resources: TutorResource[] };
const API = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "AI Tutor could not complete that request.");
  }
  return response.json();
}

export default function AITutorPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState<Conversation | null>(null);
  const [choosingMode, setChoosingMode] = useState(false);
  const [mode, setMode] = useState<TutorMode>("general");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadHistory = useCallback(async () => {
    try {
      const rows = await api<Conversation[]>("/api/tutor/conversations");
      setConversations(rows);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load chat history.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadHistory(); }, [loadHistory]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [active?.messages, busy]);

  async function startConversation(selectedMode: TutorMode) {
    setBusy(true); setError(""); setDraft("");
    try {
      const conversation = await api<Conversation>("/api/tutor/conversations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: selectedMode }) });
      setActive(conversation); setChoosingMode(false); setShowHistory(false); await loadHistory();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not start a chat."); }
    finally { setBusy(false); }
  }

  async function openConversation(id: string) {
    setBusy(true); setError(""); setDraft("");
    try {
      const conversation = await api<Conversation>(`/api/tutor/conversations/${id}`);
      setActive(conversation); setShowHistory(false); setChoosingMode(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not open this chat."); }
    finally { setBusy(false); }
  }

  async function uploadFiles(files: FileList | null) {
    if (!files || !active) return;
    setBusy(true); setError("");
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData(); formData.append("file", file);
        await api(`/api/tutor/conversations/${active.id}/files`, { method: "POST", body: formData });
      }
      const updated = await api<Conversation>(`/api/tutor/conversations/${active.id}`);
      setActive(updated); await loadHistory();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not add this file."); }
    finally { setBusy(false); if (fileInput.current) fileInput.current.value = ""; }
  }

  async function send() {
    const text = draft.trim();
    if (!active || !text || busy) return;
    setBusy(true); setError(""); setDraft("");
    const localUser: TutorMessage = { id: `local-${Date.now()}`, role: "user", content: text, created_at: new Date().toISOString() };
    setActive((current) => current ? { ...current, messages: [...(current.messages || []), localUser] } : current);
    try {
      const answer = await api<TutorMessage>(`/api/tutor/conversations/${active.id}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: text }) });
      setActive((current) => current ? { ...current, title: current.title === "New chat" ? text.slice(0, 97) : current.title, messages: [...(current.messages || []), answer] } : current);
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send this message.");
      try { setActive(await api<Conversation>(`/api/tutor/conversations/${active.id}`)); } catch { /* keep the local message visible */ }
    } finally { setBusy(false); }
  }

  const canSend = !!active && !!draft.trim() && !busy && (active.mode === "general" || active.resources.length > 0);

  return <AppLayout>
    <div className="mx-auto flex min-h-full max-w-7xl flex-col px-4 py-5 sm:px-6 md:px-8 md:py-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-tan-dark)]">Learn in your own way</p><h1 className="mt-1 font-[var(--font-serif)] text-3xl text-[var(--color-ink)]">AI Tutor</h1></div>
        <div className="flex gap-2"><button disabled={busy} onClick={() => setShowHistory((value) => !value)} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-sm text-[var(--color-ink-soft)] disabled:opacity-50 lg:hidden">{showHistory ? "Close history" : "Chat history"}</button><button disabled={busy} onClick={() => { setActive(null); setDraft(""); setChoosingMode(true); setShowHistory(false); setError(""); }} className="rounded-xl bg-[var(--color-tan-dark)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">＋ Start chat</button></div>
      </header>

      {error && <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-[var(--color-risk)]/30 bg-red-50 px-4 py-3 text-sm text-[var(--color-risk)]"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}

      <div className="grid min-h-[min(75vh,850px)] flex-1 gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className={`${showHistory ? "block" : "hidden"} rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 lg:block`}>
          <div className="flex items-center justify-between px-2 pb-3 pt-1"><h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">Recent chats</h2><button disabled={busy} onClick={() => { setChoosingMode(true); setActive(null); setDraft(""); setShowHistory(false); }} className="text-xs font-semibold text-[var(--color-tan-dark)] disabled:opacity-50">New</button></div>
          {loading ? <p className="px-2 py-4 text-sm text-[var(--color-muted)]">Loading chats…</p> : conversations.length === 0 ? <p className="px-2 py-4 text-sm leading-5 text-[var(--color-muted)]">Your previous chats will appear here.</p> : <nav className="max-h-[65vh] space-y-1 overflow-y-auto">{conversations.map((conversation) => <button key={conversation.id} disabled={busy} onClick={() => void openConversation(conversation.id)} className={`w-full rounded-xl px-3 py-3 text-left transition-colors disabled:opacity-60 ${active?.id === conversation.id ? "bg-[var(--color-tan-tint)]" : "hover:bg-[var(--color-tan-tint)]/60"}`}><span className="block truncate text-sm font-medium text-[var(--color-ink)]">{conversation.title || "New chat"}</span><span className="mt-1 block text-[11px] text-[var(--color-muted)]">{conversation.mode === "resources" ? "From my resources" : "General learning"} · {formatDate(conversation.updated_at)}</span></button>)}</nav>}
        </aside>

        <main className="flex min-h-[70vh] min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]">
          {choosingMode ? <ModePicker mode={mode} setMode={setMode} busy={busy} onStart={() => void startConversation(mode)} /> : !active ? <Welcome hasHistory={conversations.length > 0} onStart={() => setChoosingMode(true)} /> : <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] px-4 py-3 sm:px-6"><div className="min-w-0"><h2 className="truncate font-semibold text-[var(--color-ink)]">{active.title === "New chat" ? "New conversation" : active.title}</h2><p className="mt-0.5 text-xs text-[var(--color-muted)]">{active.mode === "resources" ? "Explain From My Resources" : "General Learning"}</p></div>{active.mode === "resources" && <><input ref={fileInput} type="file" multiple accept=".pdf,.docx,.pptx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain" className="hidden" onChange={(event) => void uploadFiles(event.target.files)} /><button disabled={busy} onClick={() => fileInput.current?.click()} className="rounded-xl border border-[var(--color-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--color-ink-soft)] disabled:opacity-50">＋ Add file</button></>}</div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6">
              {active.resources.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{active.resources.map((resource) => <span key={resource.id} className="inline-flex max-w-full items-center gap-2 rounded-full bg-[var(--color-tan-tint)] px-3 py-1.5 text-xs text-[var(--color-ink-soft)]"><FileIcon /><span className="max-w-[240px] truncate">{resource.name}</span></span>)}</div>}
              {active.mode === "resources" && active.resources.length === 0 && <div className="mb-4 rounded-xl border border-dashed border-[var(--color-border)] bg-white/60 p-4 text-sm leading-5 text-[var(--color-muted)]">Add a PDF, DOCX, PPTX, or TXT file. In this mode, answers are limited to your uploaded material.</div>}
              {!active.messages?.length ? <div className="m-auto max-w-lg py-10 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-tan-tint)] text-xl">✦</div><h3 className="mt-4 font-[var(--font-serif)] text-2xl">What would you like to learn?</h3><p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">Ask in your own words. The tutor will follow your requested explanation style.</p></div> : <div className="mx-auto w-full max-w-3xl space-y-5">{active.messages.map((message) => <ChatBubble key={message.id} message={message} mode={active.mode} />)}{busy && <div className="flex items-center gap-2 text-sm text-[var(--color-muted)]"><span className="inline-flex gap-1"><i className="h-2 w-2 animate-pulse rounded-full bg-[var(--color-tan)]"/><i className="h-2 w-2 animate-pulse rounded-full bg-[var(--color-tan)] [animation-delay:120ms]"/><i className="h-2 w-2 animate-pulse rounded-full bg-[var(--color-tan)] [animation-delay:240ms]"/></span>Thinking…</div>}<div ref={bottomRef}/></div>}
            </div>
            <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="border-t border-[var(--color-border)] p-3 sm:p-4"><div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-[var(--color-border)] bg-white p-2 focus-within:border-[var(--color-tan)]"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (canSend) void send(); } }} placeholder={active.mode === "resources" ? "Ask about your uploaded material…" : "Ask a concept or question…"} rows={1} maxLength={20_000} disabled={busy || (active.mode === "resources" && active.resources.length === 0)} className="max-h-36 min-h-11 flex-1 resize-y bg-transparent px-3 py-3 text-sm outline-none placeholder:text-[var(--color-muted)]"/><button disabled={!canSend} className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[var(--color-tan-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"><span>Send</span><span aria-hidden="true">↑</span></button></div><p className="mx-auto mt-2 max-w-3xl px-1 text-[11px] leading-4 text-[var(--color-muted)]">{active.mode === "resources" ? "Answers stay within the uploaded resources. Add more files whenever you need." : "The tutor adapts to the explanation style you ask for."} · Enter to send, Shift + Enter for a new line</p></form>
          </>}
        </main>
      </div>
    </div>
  </AppLayout>;
}

function ModePicker({ mode, setMode, busy, onStart }: { mode: TutorMode; setMode: (mode: TutorMode) => void; busy: boolean; onStart: () => void }) {
  return <div className="m-auto w-full max-w-2xl px-5 py-12"><p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-tan-dark)]">Choose a learning mode</p><h2 className="mt-2 text-center font-[var(--font-serif)] text-3xl">How should your tutor help?</h2><p className="mx-auto mt-2 max-w-lg text-center text-sm leading-6 text-[var(--color-muted)]">Each chat stays in the mode you select.</p><div className="mt-7 grid gap-3 sm:grid-cols-2"><ModeCard selected={mode === "resources"} title="Explain From My Resources" detail="Upload learning material. The tutor will answer only from those resources and tell you when they don't cover something." onClick={() => setMode("resources")} /><ModeCard selected={mode === "general"} title="General Learning" detail="Learn a concept with explanations shaped to the format and teaching style you request." onClick={() => setMode("general")} /></div><div className="mt-6 text-center"><button disabled={busy} onClick={onStart} className="rounded-xl bg-[var(--color-tan-dark)] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Starting…" : "Start chat"}</button></div></div>;
}

function ModeCard({ selected, title, detail, onClick }: { selected: boolean; title: string; detail: string; onClick: () => void }) { return <button onClick={onClick} aria-pressed={selected} className={`rounded-2xl border p-5 text-left transition-colors ${selected ? "border-[var(--color-tan-dark)] bg-[var(--color-tan-tint)]/60 ring-1 ring-[var(--color-tan-dark)]" : "border-[var(--color-border)] bg-white hover:bg-[var(--color-tan-tint)]/30"}`}><span className="flex items-start justify-between gap-2"><span className="font-semibold text-[var(--color-ink)]">{title}</span><span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected ? "border-[var(--color-tan-dark)] bg-[var(--color-tan-dark)] text-white" : "border-[var(--color-border)]"}`}>{selected && <span className="text-[10px]">✓</span>}</span></span><span className="mt-2 block text-sm leading-5 text-[var(--color-muted)]">{detail}</span></button>; }

function Welcome({ hasHistory, onStart }: { hasHistory: boolean; onStart: () => void }) { return <div className="m-auto max-w-xl px-6 py-16 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-tan-tint)] text-2xl">✦</div><h2 className="mt-5 font-[var(--font-serif)] text-3xl">Your learning space</h2><p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">Choose to learn from your own materials or explore a concept with general learning support.</p><button onClick={onStart} className="mt-6 rounded-xl bg-[var(--color-tan-dark)] px-5 py-3 text-sm font-semibold text-white">{hasHistory ? "Start a new chat" : "Start chat"}</button></div>; }

function ChatBubble({ message, mode }: { message: TutorMessage; mode: TutorMode }) { const user = message.role === "user"; return <div className={`flex ${user ? "justify-end" : "justify-start"}`}><div className={`max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[85%] ${user ? "rounded-br-md bg-[var(--color-tan-dark)] text-white" : "rounded-bl-md border border-[var(--color-border)] bg-white text-[var(--color-ink)]"}`}><p className={`mb-2 text-[10px] font-semibold uppercase tracking-wider ${user ? "text-white/70" : "text-[var(--color-muted)]"}`}>{user ? "You" : "AI Tutor"}</p><div className="text-sm leading-6"><FormattedText text={message.content} mode={mode} /></div></div></div>; }

function FormattedText({ text, mode }: { text: string; mode: TutorMode }) { const blocks = text.split(/```/); return <>{blocks.map((block, index) => index % 2 === 1 ? <pre key={index} className="my-3 overflow-x-auto rounded-lg bg-stone-900 p-3 text-xs leading-5 text-stone-100"><code>{block.replace(/^\w+\n/, "")}</code></pre> : <div key={index} className="space-y-1">{block.split("\n").map((line, lineIndex) => { const videoQuery = mode === "general" ? line.match(/^\s*Video search:\s*(.+)$/i) : null; return line.trim() ? <p key={lineIndex}>{videoQuery ? <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(videoQuery[1])}`} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">Search YouTube: {videoQuery[1]}</a> : renderInline(line)}</p> : <div key={lineIndex} className="h-1" />; })}</div>)}</>; }

function renderInline(text: string): ReactNode[] { const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g; const output: ReactNode[] = []; let cursor = 0; for (const match of text.matchAll(pattern)) { const start = match.index ?? 0; if (start > cursor) output.push(text.slice(cursor, start)); const token = match[0]; if (token.startsWith("**")) output.push(<strong key={start}>{token.slice(2, -2)}</strong>); else if (token.startsWith("`")) output.push(<code key={start} className="rounded bg-stone-100 px-1 py-0.5 text-[0.9em]">{token.slice(1, -1)}</code>); else { const parsed = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/); if (parsed) output.push(<a key={start} href={parsed[2]} target="_blank" rel="noreferrer" className="underline underline-offset-2">{parsed[1]}</a>); else output.push(token); } cursor = start + token.length; } if (cursor < text.length) output.push(text.slice(cursor)); return output; }

function FileIcon() { return <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 2.75h6l4 4v10.5H5z"/><path d="M11 2.75v4h4M7.5 10h5M7.5 13h5"/></svg>; }
function formatDate(value: string) { return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" }); }
