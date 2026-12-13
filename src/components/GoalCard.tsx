type GoalCardProps = {
  goal: string;
  progress: number;
  daysRemaining: number;
};

export default function GoalCard({ goal, progress, daysRemaining }: GoalCardProps) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
      <div className="flex items-start justify-between">
        <p className="text-sm text-[var(--color-muted)]">Current goal</p>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          className="text-[var(--color-tan)]"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
        </svg>
      </div>

      <p className="mt-2 font-[var(--font-serif)] text-lg text-[var(--color-ink)]">
        {goal}
      </p>

      <div className="mt-6">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-[var(--color-ink-soft)]">Progress</span>
          <span className="text-sm font-medium text-[var(--color-ink)]">
            {progress}%
          </span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-[var(--color-tan-tint)]">
          <div
            className="h-2 rounded-full bg-[var(--color-tan-dark)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <p className="mt-auto pt-6 text-sm text-[var(--color-muted)]">
        {daysRemaining} days remaining
      </p>
    </div>
  );
}
