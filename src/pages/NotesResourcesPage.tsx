import { useCallback, useEffect, useState, type FormEvent } from "react";
import AppLayout from "../components/AppLayout";

type ResourceCategory = "free_books" | "pyq_bank" | "study_material" | "research_papers" | "practice_questions" | "video_lectures";
type Availability = "Free" | "Paid" | "Restricted" | "Unknown";
type Relevance = "High" | "Medium" | "Low";
type Resource = { id: string; title: string; description: string; category: ResourceCategory; category_label: string; publisher: string | null; source_website: string; availability: Availability; relevance: Relevance; url: string; subject_topic: string; bookmarked: boolean; created_at?: string };
type SearchForm = { subject_topic: string; degree: string; level: "" | "beginner" | "intermediate" | "advanced" };
const API = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const CATEGORIES: { id: ResourceCategory; label: string; description: string }[] = [
  { id: "free_books", label: "Free books", description: "Open textbooks and books" },
  { id: "pyq_bank", label: "PYQ banks", description: "Past papers and question banks" },
  { id: "study_material", label: "Study material", description: "Notes, course pages, and lectures" },
  { id: "research_papers", label: "Research papers", description: "Papers and academic repositories" },
  { id: "practice_questions", label: "Practice questions", description: "Exercises and problem sets" },
  { id: "video_lectures", label: "Video lectures (YouTube)", description: "Videos and official playlists" },
];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "Notes & Resources could not complete that request.");
  }
  return response.json();
}

export default function NotesResourcesPage() {
  const [form, setForm] = useState<SearchForm>({ subject_topic: "", degree: "", level: "" });
  const [selectedCategories, setSelectedCategories] = useState<ResourceCategory[]>([]);
  const [results, setResults] = useState<Resource[]>([]);
  const [bookmarks, setBookmarks] = useState<Resource[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [searching, setSearching] = useState(false);
  const [savingUrl, setSavingUrl] = useState("");
  const [loadingBookmarks, setLoadingBookmarks] = useState(true);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const loadBookmarks = useCallback(async () => {
    try { setBookmarks(await api<Resource[]>("/api/notes-resources/bookmarks")); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load your bookmarks."); }
    finally { setLoadingBookmarks(false); }
  }, []);
  useEffect(() => { void loadBookmarks(); }, [loadBookmarks]);

  function toggleCategory(category: ResourceCategory) {
    setSelectedCategories((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    if (!form.subject_topic.trim() || selectedCategories.length === 0 || searching) return;
    setSearching(true); setError(""); setSearched(true); setShowLibrary(false); setResults([]);
    try {
      const response = await api<{ subject_topic: string; results: Resource[]; result_count: number }>("/api/notes-resources/search", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject_topic: form.subject_topic.trim(), categories: selectedCategories, degree: form.degree.trim() || null, level: form.level || null }),
      });
      const savedUrls = new Set(bookmarks.map((item) => item.url));
      setResults(response.results.map((item) => ({ ...item, bookmarked: savedUrls.has(item.url) })));
    } catch (err) { setError(err instanceof Error ? err.message : "Resource search failed."); }
    finally { setSearching(false); }
  }

  async function bookmark(resource: Resource) {
    if (resource.bookmarked || savingUrl) return;
    setSavingUrl(resource.url); setError("");
    try {
      const saved = await api<Resource>("/api/notes-resources/bookmarks", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: resource.title, description: resource.description, category: resource.category, publisher: resource.publisher, source_website: resource.source_website, availability: resource.availability, relevance: resource.relevance, url: resource.url, subject_topic: resource.subject_topic }),
      });
      setBookmarks((current) => current.some((item) => item.url === saved.url) ? current : [saved, ...current]);
      setResults((current) => current.map((item) => item.url === saved.url ? { ...item, bookmarked: true } : item));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save this bookmark."); }
    finally { setSavingUrl(""); }
  }

  const displayedResources = showLibrary ? bookmarks : results;
  const emptyLibrary = showLibrary && bookmarks.length === 0;

  return <AppLayout>
    <div className="mx-auto min-h-full max-w-6xl px-4 py-6 sm:px-6 md:px-8 md:py-9">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-tan-dark)]">Find learning materials</p><h1 className="mt-2 font-[var(--font-serif)] text-3xl text-[var(--color-ink)] sm:text-4xl">Notes & Resources</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[var(--color-muted)]">Search the web for academic resources matched to your subject and level.</p></div>
        <button onClick={() => setShowLibrary((value) => !value)} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${showLibrary ? "border-[var(--color-tan-dark)] bg-[var(--color-tan-tint)] text-[var(--color-ink)]" : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-ink-soft)]"}`}>{showLibrary ? "Search resources" : `Bookmark library (${bookmarks.length})`}</button>
      </header>

      {error && <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-[var(--color-risk)]/30 bg-red-50 px-4 py-3 text-sm text-[var(--color-risk)]"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}

      <form onSubmit={(event) => void search(event)} className="mb-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 sm:p-7">
        <label className="block text-sm font-semibold text-[var(--color-ink)]">Subject, topic, or course name<input required minLength={2} maxLength={240} value={form.subject_topic} onChange={(event) => setForm({ ...form, subject_topic: event.target.value })} placeholder="e.g. Engineering Mathematics: Linear Algebra" className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[var(--color-tan)]" /></label>
        <fieldset className="mt-5"><legend className="text-sm font-semibold text-[var(--color-ink)]">Resource categories <span className="font-normal text-[var(--color-muted)]">(choose one or more)</span></legend><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{CATEGORIES.map((category) => <label key={category.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${selectedCategories.includes(category.id) ? "border-[var(--color-tan)] bg-[var(--color-tan-tint)]/45" : "border-[var(--color-border)] bg-white hover:bg-[var(--color-tan-tint)]/20"}`}><input type="checkbox" checked={selectedCategories.includes(category.id)} onChange={() => toggleCategory(category.id)} className="mt-1 accent-[var(--color-tan-dark)]"/><span><span className="block text-sm font-medium text-[var(--color-ink)]">{category.label}</span><span className="mt-0.5 block text-xs text-[var(--color-muted)]">{category.description}</span></span></label>)}</div></fieldset>
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-[var(--color-ink)]">Degree or course <span className="font-normal text-[var(--color-muted)]">(optional)</span><input maxLength={160} value={form.degree} onChange={(event) => setForm({ ...form, degree: event.target.value })} placeholder="e.g. B.Tech Computer Science" className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--color-tan)]"/></label><label className="block text-sm font-medium text-[var(--color-ink)]">Academic level <span className="font-normal text-[var(--color-muted)]">(optional)</span><select value={form.level} onChange={(event) => setForm({ ...form, level: event.target.value as SearchForm["level"] })} className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-sm outline-none"><option value="">Choose level</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label></div>
        <div className="mt-6 flex flex-wrap items-center gap-3"><button disabled={searching || !form.subject_topic.trim() || selectedCategories.length === 0} className="rounded-xl bg-[var(--color-tan-dark)] px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{searching ? "Searching academic sources…" : "Search Resources"}</button><p className="text-xs leading-5 text-[var(--color-muted)]">Search uses free web search. Source availability is based on public search information and may vary by region.</p></div>
      </form>

      {showLibrary ? <section><div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-[var(--font-serif)] text-2xl">Bookmark library</h2><p className="mt-1 text-sm text-[var(--color-muted)]">Saved resources for later.</p></div></div>{loadingBookmarks ? <EmptyState title="Loading bookmarks…" /> : emptyLibrary ? <EmptyState title="No saved resources yet" text="Bookmark a search result to keep it in this library." /> : <ResourceGroups resources={displayedResources} onBookmark={bookmark} savingUrl={savingUrl} />}</section> : <section><div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="font-[var(--font-serif)] text-2xl">{results.length ? `Resources for ${form.subject_topic}` : "Search results"}</h2>{results.length > 0 && <p className="mt-1 text-sm text-[var(--color-muted)]">{results.length} web results · grouped by category</p>}</div></div>{searching ? <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] px-5 py-12 text-center"><div className="mx-auto flex w-fit gap-1"><i className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--color-tan)]"/><i className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--color-tan)] [animation-delay:120ms]"/><i className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--color-tan)] [animation-delay:240ms]"/></div><p className="mt-4 text-sm text-[var(--color-muted)]">Searching public web results for each selected category…</p></div> : results.length > 0 ? <ResourceGroups resources={displayedResources} onBookmark={bookmark} savingUrl={savingUrl} /> : searched ? <EmptyState title="No resources found" text="No results were returned for those categories. Try a more specific subject or select fewer categories." /> : <EmptyState title="Search for your next resource" text="Enter a subject or course, choose the kinds of resources you need, and search for current public web results." />}</section>}
    </div>
  </AppLayout>;
}

function ResourceGroups({ resources, onBookmark, savingUrl }: { resources: Resource[]; onBookmark: (resource: Resource) => void; savingUrl: string }) {
  const groups = CATEGORIES.map((category) => ({ ...category, resources: resources.filter((resource) => resource.category === category.id) })).filter((group) => group.resources.length > 0);
  return <div className="space-y-7">{groups.map((group) => <section key={group.id}><h3 className="mb-3 font-[var(--font-serif)] text-xl">{group.label}<span className="ml-2 align-middle font-sans text-xs font-normal text-[var(--color-muted)]">{group.resources.length}</span></h3><div className="grid gap-3 md:grid-cols-2">{group.resources.map((resource) => <ResourceCard key={resource.id || resource.url} resource={resource} onBookmark={onBookmark} saving={savingUrl === resource.url} />)}</div></section>)}</div>;
}

function ResourceCard({ resource, onBookmark, saving }: { resource: Resource; onBookmark: (resource: Resource) => void; saving: boolean }) {
  const availabilityColors: Record<Availability, string> = { Free: "bg-emerald-50 text-emerald-800", Unknown: "bg-stone-100 text-stone-700", Restricted: "bg-amber-50 text-amber-900", Paid: "bg-rose-50 text-rose-800" };
  const relevanceLabel: Record<Relevance, string> = { High: "Strong match", Medium: "Related match", Low: "Partial match" };
  return <article className="flex min-w-0 flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"><div className="flex-1"><h4 className="font-semibold leading-6 text-[var(--color-ink)]">{resource.title}</h4><p className="mt-2 text-sm leading-5 text-[var(--color-ink-soft)]">{resource.description}</p><dl className="mt-4 space-y-2 text-xs"><div className="flex flex-wrap items-center gap-2"><dt className="text-[var(--color-muted)]">Category</dt><dd className="font-medium text-[var(--color-ink-soft)]">{resource.category_label}</dd></div>{resource.publisher && <div className="flex flex-wrap items-center gap-2"><dt className="text-[var(--color-muted)]">University / publisher</dt><dd className="font-medium text-[var(--color-ink-soft)]">{resource.publisher}</dd></div>}<div className="flex flex-wrap items-center gap-2"><dt className="text-[var(--color-muted)]">Source website</dt><dd className="font-medium text-[var(--color-ink-soft)]">{resource.source_website}</dd></div><div className="flex flex-wrap items-center gap-2"><dt className="text-[var(--color-muted)]">Availability</dt><dd><span className={`rounded-full px-2.5 py-1 font-medium ${availabilityColors[resource.availability]}`}>{resource.availability}</span></dd></div><div className="flex flex-wrap items-center gap-2"><dt className="text-[var(--color-muted)]">Relevance</dt><dd className="font-medium text-[var(--color-ink-soft)]">{relevanceLabel[resource.relevance]}</dd></div></dl></div><div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-4"><a href={resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-tan-dark)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">Open Resource <span aria-hidden="true">↗</span></a><button disabled={resource.bookmarked || saving} onClick={() => onBookmark(resource)} className="rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-ink-soft)] disabled:cursor-default disabled:opacity-60">{resource.bookmarked ? "Bookmarked" : saving ? "Saving…" : "☆ Bookmark"}</button></div></article>;
}

function EmptyState({ title, text }: { title: string; text?: string }) { return <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-tan-tint)] text-xl">⌕</div><h3 className="mt-4 font-[var(--font-serif)] text-xl">{title}</h3>{text && <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--color-muted)]">{text}</p>}</div>; }
