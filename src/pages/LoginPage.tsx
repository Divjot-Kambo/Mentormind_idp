import LoginForm from "../components/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen w-full bg-[var(--color-cream)]">
      {/* Left: branding */}
      <div className="hidden w-1/2 flex-col justify-center px-16 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--color-tan-dark)] font-[var(--font-serif)] text-base text-[var(--color-cream)]">
            M
          </div>
          <span className="font-[var(--font-serif)] text-lg text-[var(--color-ink)]">
            MentorMind AI
          </span>
        </div>

        <h1 className="mt-10 max-w-md font-[var(--font-serif)] text-3xl leading-snug text-[var(--color-ink)]">
          Your personal AI study mentor.
        </h1>
        <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[var(--color-ink-soft)]">
          Understand your learning. Follow your goals. Know what to do next.
        </p>

        <svg
          className="mt-14 text-[var(--color-tan)]"
          width="220"
          height="140"
          viewBox="0 0 220 140"
          fill="none"
        >
          <circle cx="40" cy="70" r="3" fill="currentColor" />
          <circle cx="110" cy="30" r="3" fill="currentColor" />
          <circle cx="180" cy="60" r="3" fill="currentColor" />
          <circle cx="150" cy="110" r="3" fill="currentColor" />
          <circle cx="70" cy="115" r="3" fill="currentColor" />
          <path
            d="M40 70 L110 30 L180 60 L150 110 L70 115 L40 70 M110 30 L150 110 M70 115 L180 60"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.5"
          />
        </svg>
      </div>

      {/* Right: login card */}
      <div className="flex w-full items-center justify-center px-6 py-16 lg:w-1/2">
        <div className="flex w-full max-w-sm flex-col items-center">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-tan-dark)] font-[var(--font-serif)] text-sm text-[var(--color-cream)]">
              M
            </div>
            <span className="font-[var(--font-serif)] text-base text-[var(--color-ink)]">
              MentorMind AI
            </span>
          </div>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
