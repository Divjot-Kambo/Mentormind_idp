type RecommendationCardProps = {
  title: string;
  description: string;
  mastery: number;
  confidence: number;
  forgettingRisk: string;
  prerequisiteGap: string;
};

export default function RecommendationCard({
  title,
  description,
  mastery,
  confidence,
  forgettingRisk,
  prerequisiteGap,
}: RecommendationCardProps) {
  const stats = [
    { label: "Mastery", value: `${mastery}%` },
    { label: "Confidence", value: `${confidence}%` },
    { label: "Forgetting risk", value: forgettingRisk },
    { label: "Prerequisite gap", value: prerequisiteGap },
  ];

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
      <p className="text-sm text-[var(--color-muted)]">Today's recommendation</p>
      <p className="mt-2 font-[var(--font-serif)] text-lg text-[var(--color-ink)]">
        {title}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
        {description}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="text-xs text-[var(--color-muted)]">{stat.label}</p>
            <p className="mt-1 text-sm font-medium text-[var(--color-ink)]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="mt-6 w-full rounded-lg bg-[var(--color-tan-dark)] py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 sm:w-auto sm:self-start sm:px-5"
      >
        Start Session
      </button>
    </div>
  );
}
