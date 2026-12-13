type StatCardProps = {
  label: string;
  value: string;
};

export default function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
      <p className="text-xs text-[var(--color-muted)]">{label}</p>
      <p className="mt-2 font-[var(--font-serif)] text-xl text-[var(--color-ink)]">
        {value}
      </p>
    </div>
  );
}
