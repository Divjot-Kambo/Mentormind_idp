import { useNavigate } from "react-router-dom";

export default function LoginForm() {
  const navigate = useNavigate();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    // No real authentication in this prototype — any input signs in.
    navigate("/dashboard");
  };

  return (
    <div className="w-full max-w-sm rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8">
      <h2 className="font-[var(--font-serif)] text-2xl text-[var(--color-ink)]">
        Welcome back
      </h2>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        Continue your learning journey with MentorMind AI.
      </p>

      <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email" className="text-sm text-[var(--color-ink-soft)]">
            Email
          </label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)] focus:border-[var(--color-tan)]"
          />
        </div>

        <div>
          <label htmlFor="password" className="text-sm text-[var(--color-ink-soft)]">
            Password
          </label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)] focus:border-[var(--color-tan)]"
          />
        </div>

        <div className="flex items-center justify-between pt-1 text-sm">
          <label className="flex items-center gap-2 text-[var(--color-ink-soft)]">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-[var(--color-border)] accent-[var(--color-tan-dark)]"
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={() => navigate("/forgot-password")}
            className="text-[var(--color-tan-dark)] hover:underline"
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-[var(--color-tan-dark)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          Sign in
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--color-muted)]">
        Don't have an account?{" "}
        <button
          type="button"
          onClick={() => navigate("/create-account")}
          className="font-medium text-[var(--color-tan-dark)] hover:underline"
        >
          Create one
        </button>
      </p>
    </div>
  );
}
