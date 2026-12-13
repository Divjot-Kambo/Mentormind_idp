import AppLayout from "../components/AppLayout";
import TopHeader from "../components/TopHeader";
import GoalCard from "../components/GoalCard";
import RecommendationCard from "../components/RecommendationCard";
import StatCard from "../components/StatCard";
import SkillOverview from "../components/SkillOverview";
import RecentActivity from "../components/RecentActivity";
import {
  student,
  recommendation,
  learningDna,
  skills,
  recentActivity,
} from "../data/mockData";

export default function DashboardPage() {
  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl px-6 py-8 lg:px-10">
        <TopHeader name={student.name} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <GoalCard
              goal={student.goal}
              progress={student.goalProgress}
              daysRemaining={student.daysRemaining}
            />
          </div>
          <div className="lg:col-span-3">
            <RecommendationCard
              title={recommendation.title}
              description={recommendation.description}
              mastery={recommendation.mastery}
              confidence={recommendation.confidence}
              forgettingRisk={recommendation.forgettingRisk}
              prerequisiteGap={recommendation.prerequisiteGap}
            />
          </div>
        </div>

        <div className="mt-8">
          <p className="mb-4 font-[var(--font-serif)] text-base text-[var(--color-ink)]">
            Learning DNA snapshot
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {learningDna.map((item) => (
              <StatCard key={item.label} label={item.label} value={item.value} />
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <SkillOverview skills={skills} />
          </div>
          <div className="lg:col-span-2">
            <RecentActivity items={recentActivity} />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
