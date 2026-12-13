type PlaceholderPageProps = {
  moduleName: string;
};

export default function PlaceholderPage({ moduleName }: PlaceholderPageProps) {
  return (
    <div className="flex h-full items-center justify-center px-6">
      <div className="text-center">
        <p className="text-sm text-[var(--color-muted)]">Coming soon</p>
        <h1 className="mt-2 font-[var(--font-serif)] text-2xl text-[var(--color-ink)]">
          {moduleName}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          This module is part of the MentorMind AI system.
        </p>
      </div>
    </div>
  );
}
