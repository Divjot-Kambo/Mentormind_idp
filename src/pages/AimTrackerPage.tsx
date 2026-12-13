import { useCallback, useEffect, useState, type FormEvent } from "react";
import AppLayout from "../components/AppLayout";

type Task = { id: string; title: string; kind: "learn" | "revise" | "practice"; minutes: number; guidance: string; done: boolean };
type PlanDay = { date: string; tasks: Task[] };
type Roadmap = { id: string; goal: string; deadline: string; daily_minutes: number; created_at: string; days: PlanDay[]; completed_at: string | null; short_timeline: boolean; timeline_warning: string };
type MissionInput = { goal: string; deadline: string; daily_minutes: number; current_level: string };
const API = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const localDate = (value = new Date()) => `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
const prettyDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "The Aim Tracker service could not complete that request.");
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export default function AimTrackerPage() {
  const [missions, setMissions] = useState<Roadmap[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [today, setToday] = useState(() => localDate());
  const [form, setForm] = useState<MissionInput>({ goal: "", deadline: "", daily_minutes: 90, current_level: "beginner" });
  const [confirmDelete, setConfirmDelete] = useState("");

  const refresh = useCallback(async (preferred?: string) => {
    try {
      const data = await api<Roadmap[]>("/api/roadmaps");
      setMissions(data);
      setSelectedId((current) => preferred && data.some((r) => r.id === preferred) ? preferred : data.some((r) => r.id === current) ? current : data.find((r) => !r.completed_at)?.id || data[0]?.id || "");
      setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load your roadmaps."); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    let timer: number;
    const refreshDate = () => {
      setToday(localDate());
      const nextMidnight = new Date();
      nextMidnight.setHours(24, 0, 0, 100);
      timer = window.setTimeout(refreshDate, nextMidnight.getTime() - Date.now());
    };
    const nextMidnight = new Date();
    nextMidnight.setHours(24, 0, 0, 100);
    timer = window.setTimeout(refreshDate, nextMidnight.getTime() - Date.now());
    return () => window.clearTimeout(timer);
  }, []);

  const active = missions.filter((r) => !r.completed_at);
  const history = missions.filter((r) => r.completed_at);
  const selected = missions.find((r) => r.id === selectedId);
  const allTasks = selected?.days.flatMap((d) => d.tasks) ?? [];
  const doneCount = allTasks.filter((t) => t.done).length;
  const progress = allTasks.length ? Math.round(doneCount / allTasks.length * 100) : 0;
  const backlog = selected?.days.flatMap((d) => d.date < today ? d.tasks.filter((t) => !t.done) : []).length ?? 0;
  const backlogTone = backlog > 5 ? "risk" : backlog > 3 ? "warn" : "good";
  const shortfall = selected ? Math.ceil((new Date(`${selected.deadline}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86400000) : 0;
  const shortfallWarning = selected?.short_timeline;

  async function createMission(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const created = await api<Roadmap>("/api/roadmaps", { method: "POST", body: JSON.stringify({ ...form, start_date: today }) });
      setShowForm(false); setForm({ goal: "", deadline: "", daily_minutes: 90, current_level: "beginner" }); await refresh(created.id);
    } catch (err) { setError(err instanceof Error ? err.message : "Roadmap generation failed."); }
    finally { setBusy(false); }
  }

  async function toggleTask(task: Task) {
    if (!selected) return;
    setBusy(true); setError("");
    try {
      await api(`/api/roadmaps/${selected.id}/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ done: !task.done }) });
      await refresh(selected.id);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update task."); }
    finally { setBusy(false); }
  }

  async function deleteMission(id: string) {
    setBusy(true);
    try { await api(`/api/roadmaps/${id}`, { method: "DELETE" }); setConfirmDelete(""); await refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete roadmap."); }
    finally { setBusy(false); }
  }

  return <AppLayout>
    <div className="mx-auto min-h-full max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-9">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-tan-dark)]">Plan with purpose</p><h1 className="mt-2 font-[var(--font-serif)] text-3xl text-[var(--color-ink)] sm:text-4xl">Aim Tracker</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[var(--color-muted)]">Turn an engineering goal into a realistic, day-by-day learning plan.</p></div>
        <div className="flex gap-2"><button onClick={() => setShowHistory((v) => !v)} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2.5 text-sm text-[var(--color-ink-soft)] hover:bg-white">{showHistory ? "Active missions" : `History (${history.length})`}</button><button onClick={() => { setShowHistory(false); setShowForm(true); }} className="rounded-xl bg-[var(--color-tan-dark)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">＋ New mission</button></div>
      </header>

      {error && <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-[var(--color-risk)]/30 bg-red-50 px-4 py-3 text-sm text-[var(--color-risk)]"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}

      {showHistory ? <section className="space-y-3">{history.length === 0 ? <EmptyState title="Your completed missions will appear here" text="Finish every task in a roadmap to add it to your history." /> : history.map((roadmap) => <MissionRow key={roadmap.id} roadmap={roadmap} selected={selectedId === roadmap.id} onSelect={() => { setSelectedId(roadmap.id); setShowHistory(false); }} onDelete={() => setConfirmDelete(roadmap.id)} />)}</section> : <>
        {active.length > 0 && <div className="mb-5 flex gap-2 overflow-x-auto pb-1">{active.map((roadmap) => <button key={roadmap.id} onClick={() => setSelectedId(roadmap.id)} className={`shrink-0 rounded-full border px-4 py-2 text-sm ${selectedId === roadmap.id ? "border-[var(--color-tan-dark)] bg-[var(--color-tan-tint)] font-semibold text-[var(--color-ink)]" : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted)]"}`}>{roadmap.goal}</button>)}</div>}
        {!selected ? <EmptyState title={active.length ? "Select a mission" : "Start with one clear goal"} text="Create a mission and Gemini will shape it into a practical study roadmap." onAction={() => setShowForm(true)} /> : selected.completed_at ? <div className="victory-card mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-14 text-center"><span className="inline-block animate-bounce text-5xl" aria-hidden="true">🎉</span><p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">Mission archived</p><h2 className="mt-2 font-[var(--font-serif)] text-3xl text-emerald-950">You did it!</h2><p className="mt-2 text-emerald-900">You completed <strong>{selected.goal}</strong>. Your roadmap is safely saved in history.</p><button onClick={() => setShowHistory(true)} className="mt-6 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900">View history</button></div> : <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">Current mission</p><h2 className="mt-2 font-[var(--font-serif)] text-2xl text-[var(--color-ink)] sm:text-3xl">{selected.goal}</h2><p className="mt-2 text-sm text-[var(--color-muted)]">Deadline {prettyDate(selected.deadline)} · {selected.daily_minutes} min per day</p></div><button aria-label="Delete roadmap" onClick={() => setConfirmDelete(selected.id)} className="rounded-lg px-3 py-2 text-sm text-[var(--color-muted)] hover:bg-red-50 hover:text-[var(--color-risk)]">Delete</button></div>
            {shortfallWarning && <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"><strong>Short timeline:</strong> You may learn the fundamentals and concepts for this, but mastering need more time and effort. {selected.timeline_warning}</div>}
            <div className="mt-6"><div className="mb-2 flex justify-between text-xs text-[var(--color-muted)]"><span>Roadmap progress</span><span>{progress}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-[var(--color-tan-tint)]"><div className="h-full rounded-full bg-[var(--color-good)] transition-all" style={{ width: `${progress}%` }} /></div></div>
            {progress === 100 && <div className="victory-card mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center"><span className="text-3xl" aria-hidden="true">🎉</span><h3 className="mt-2 font-[var(--font-serif)] text-2xl text-emerald-900">Mission accomplished!</h3><p className="mt-1 text-sm text-emerald-800">You showed up for the goal you set. This roadmap is now in your history.</p></div>}
            <h3 className="mb-3 mt-7 font-[var(--font-serif)] text-xl">Your roadmap</h3>
            <div className="space-y-3">{selected.days.map((day) => <article key={day.date} className={`rounded-xl border p-4 ${day.date === today ? "border-[var(--color-tan)] bg-[var(--color-tan-tint)]/35" : "border-[var(--color-border)]"}`}><div className="mb-3 flex items-center justify-between gap-2"><div><span className="font-semibold text-[var(--color-ink)]">{prettyDate(day.date)}</span>{day.date === today && <span className="ml-2 rounded-full bg-[var(--color-tan-tint)] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide">Today</span>}</div><span className="text-xs text-[var(--color-muted)]">{day.tasks.reduce((sum, task) => sum + task.minutes, 0)} min</span></div><div className="space-y-2">{day.tasks.map((task) => <label key={task.id} className="flex cursor-pointer items-start gap-3 rounded-lg bg-white/70 p-3"><input type="checkbox" checked={task.done} disabled={busy || !!selected.completed_at} onChange={() => void toggleTask(task)} className="mt-1 accent-[var(--color-good)]" /><span className="min-w-0 flex-1"><span className={`block text-sm font-medium ${task.done ? "text-[var(--color-muted)] line-through" : "text-[var(--color-ink)]"}`}>{task.title}</span><span className="mt-1 block text-xs leading-5 text-[var(--color-muted)]">{task.guidance}</span></span><span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-tan-dark)]">{task.kind} · {task.minutes}m</span></label>)}</div></article>)}</div>
          </section>
          <aside className="space-y-4 lg:sticky lg:top-7 lg:self-start"><div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"><p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">Mission stats</p><p className="mt-4 font-[var(--font-serif)] text-4xl">{progress}%</p><p className="mt-1 text-sm text-[var(--color-muted)]">{doneCount} of {allTasks.length} tasks complete</p><div className={`mt-5 rounded-xl p-4 ${backlogTone === "risk" ? "bg-red-50 text-red-800" : backlogTone === "warn" ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}><p className="text-xs font-semibold uppercase tracking-wide">Backlog</p><p className="mt-1 text-3xl font-semibold">{backlog}</p><p className="mt-1 text-xs">{backlogTone === "risk" ? "Prioritize catching up." : backlogTone === "warn" ? "Make a small catch-up plan." : "You're keeping up."}</p></div><p className="mt-4 text-xs leading-5 text-[var(--color-muted)]">{selected.days.length} planned study days · {selected.deadline > today ? `${shortfall} days left` : selected.deadline === today ? "Deadline is today" : "Deadline passed"}</p></div>
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"><p className="font-semibold">Study rhythm</p><div className="mt-4 space-y-3 text-sm"><Legend kind="learn" title="Learn" text="New ideas and concepts"/><Legend kind="revise" title="Revise" text="Recall and reinforce"/><Legend kind="practice" title="Practice" text="Try a quiz, PYQ, or mini project"/></div><p className="mt-4 border-t border-[var(--color-border)] pt-3 text-xs leading-5 text-[var(--color-muted)]">Practice suggestions are self-guided. MentorMind won't administer tests.</p></div>
          </aside>
        </div>}
      </>}
    </div>

    {showForm && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}><form onSubmit={createMission} className="max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-[var(--color-card)] p-5 shadow-2xl sm:rounded-2xl sm:p-7"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-tan-dark)]">New mission</p><h2 className="mt-1 font-[var(--font-serif)] text-2xl">What are you working toward?</h2></div><button type="button" onClick={() => setShowForm(false)} className="px-2 text-2xl text-[var(--color-muted)]" aria-label="Close">×</button></div><p className="mt-2 text-sm leading-5 text-[var(--color-muted)]">For now, Aim Tracker supports engineering subjects and topics.</p><label className="mt-5 block text-sm font-medium">Goal or subject<input required maxLength={180} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="e.g. Master data structures and algorithms" className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none focus:border-[var(--color-tan)]" /></label><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Deadline / exam date<input required type="date" min={today} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-white px-3 py-3 outline-none focus:border-[var(--color-tan)]" /></label><label className="text-sm font-medium">Daily study time<div className="mt-2 flex items-center gap-2"><input required type="number" min={0.5} max={12} step={0.25} value={form.daily_minutes / 60} onChange={(e) => setForm({ ...form, daily_minutes: Math.round(Number(e.target.value) * 60) })} className="w-full rounded-xl border border-[var(--color-border)] bg-white px-3 py-3 outline-none" /><span className="text-sm text-[var(--color-muted)]">hours/day</span></div></label></div><label className="mt-4 block text-sm font-medium">Current familiarity<select value={form.current_level} onChange={(e) => setForm({ ...form, current_level: e.target.value })} className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-3"><option value="beginner">New to it</option><option value="some">I know some of the basics</option><option value="intermediate">I have studied this before</option></select></label><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[var(--color-border)] px-4 py-3 text-sm">Cancel</button><button disabled={busy} className="rounded-xl bg-[var(--color-tan-dark)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Building your roadmap…" : "Build my roadmap"}</button></div><p className="mt-3 text-center text-xs text-[var(--color-muted)]">Gemini creates a paced plan with learning, revision, and suggested practice.</p></form></div>}

    {confirmDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><div className="w-full max-w-sm rounded-2xl bg-[var(--color-card)] p-6"><h2 className="font-[var(--font-serif)] text-xl">Delete this roadmap?</h2><p className="mt-2 text-sm text-[var(--color-muted)]">Its tasks and progress will be permanently removed.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setConfirmDelete("")} className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm">Cancel</button><button disabled={busy} onClick={() => void deleteMission(confirmDelete)} className="rounded-lg bg-[var(--color-risk)] px-4 py-2 text-sm font-semibold text-white">Delete roadmap</button></div></div></div>}
  </AppLayout>;
}

function EmptyState({ title, text, onAction }: { title: string; text: string; onAction?: () => void }) { return <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-tan-tint)] text-2xl">✦</div><h2 className="mt-4 font-[var(--font-serif)] text-2xl">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--color-muted)]">{text}</p>{onAction && <button onClick={onAction} className="mt-5 rounded-xl bg-[var(--color-tan-dark)] px-5 py-2.5 text-sm font-semibold text-white">＋ New mission</button>}</div>; }
function MissionRow({ roadmap, selected, onSelect, onDelete }: { roadmap: Roadmap; selected: boolean; onSelect: () => void; onDelete: () => void }) { const tasks = roadmap.days.flatMap((day) => day.tasks); return <div className={`flex items-center gap-3 rounded-2xl border bg-[var(--color-card)] p-4 ${selected ? "border-[var(--color-tan)]" : "border-[var(--color-border)]"}`}><button onClick={onSelect} className="min-w-0 flex-1 text-left"><span className="block truncate font-semibold">{roadmap.goal}</span><span className="mt-1 block text-xs text-[var(--color-muted)]">Completed {roadmap.completed_at ? prettyDate(roadmap.completed_at.slice(0, 10)) : ""} · {tasks.length} study tasks</span></button><button onClick={onDelete} className="rounded-lg px-3 py-2 text-sm text-[var(--color-muted)] hover:bg-red-50 hover:text-[var(--color-risk)]">Delete</button></div>; }
function Legend({ kind, title, text }: { kind: Task["kind"]; title: string; text: string }) { const colors = { learn: "bg-sky-100 text-sky-800", revise: "bg-violet-100 text-violet-800", practice: "bg-amber-100 text-amber-800" }; return <div className="flex items-center gap-3"><span className={`w-[68px] rounded-full px-2 py-1 text-center text-[10px] font-semibold uppercase ${colors[kind]}`}>{title}</span><span className="text-xs text-[var(--color-muted)]">{text}</span></div>; }
