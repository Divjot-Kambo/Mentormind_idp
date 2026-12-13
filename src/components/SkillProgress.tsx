import type { SkillLevel } from "../data/mockData";

type SkillProgressProps = {
  name: string;
  value: number;
  level: SkillLevel;
};

const levelColor: Record<SkillLevel, string> = {
  Strong: "text-[var(--color-good)]",
  Developing: "text-[var(--color-warn)]",
  "Needs Attention": "text-[var(--color-risk)]",
};

const barColor: Record<SkillLevel, string> = {
  Strong: "bg-[var(--color-good)]",
  Developing: "bg-[var(--color-warn)]",
  "Needs Attention": "bg-[var(--color-risk)]",
};

export default function SkillProgress({ name, value, level }: SkillProgressProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-[var(--color-ink)]">{name}</span>
        <span className="flex items-baseline gap-2">
          <span className="text-[var(--color-ink-soft)]">{value}%</span>
          <span className={`text-xs font-medium ${levelColor[level]}`}>{level}</span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--color-tan-tint)]">
        <div
          className={`h-1.5 rounded-full ${barColor[level]}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
