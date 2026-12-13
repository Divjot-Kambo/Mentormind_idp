type ActivityItem = {
  title: string;
  detail: string;
  time: string;
};

type RecentActivityProps = {
  items: ActivityItem[];
};

export default function RecentActivity({ items }: RecentActivityProps) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
      <p className="mb-4 font-[var(--font-serif)] text-base text-[var(--color-ink)]">
        Recent activity
      </p>
      <div className="divide-y divide-[var(--color-border)]">
        {items.map((item) => (
          <div key={item.title} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
            <div>
              <p className="text-sm text-[var(--color-ink)]">{item.title}</p>
              <p className="mt-0.5 text-xs text-[var(--color-muted)]">{item.detail}</p>
            </div>
            <span className="text-xs text-[var(--color-muted)]">{item.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
