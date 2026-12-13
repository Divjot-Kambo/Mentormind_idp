import SkillProgress from "./SkillProgress";
import type { SkillLevel } from "../data/mockData";

type SkillOverviewProps = {
  skills: { name: string; value: number; level: SkillLevel }[];
};

export default function SkillOverview({ skills }: SkillOverviewProps) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
      <p className="mb-5 font-[var(--font-serif)] text-base text-[var(--color-ink)]">
        Skill overview
      </p>
      <div className="space-y-5">
        {skills.map((skill) => (
          <SkillProgress
            key={skill.name}
            name={skill.name}
            value={skill.value}
            level={skill.level}
          />
        ))}
      </div>
    </div>
  );
}
