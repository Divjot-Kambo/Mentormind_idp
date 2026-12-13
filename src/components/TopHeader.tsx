type TopHeaderProps = {
  name: string;
};

export default function TopHeader({ name }: TopHeaderProps) {
  return (
    <div className="mb-6">
      <h1 className="font-[var(--font-serif)] text-2xl text-[var(--color-ink)]">
        Good morning, {name} 👋
      </h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        Here's your learning state today.
      </p>
    </div>
  );
}
