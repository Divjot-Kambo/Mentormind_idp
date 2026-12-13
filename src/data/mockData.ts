// Static mock data only. No API calls, no persistence, no calculations.

export const student = {
  name: "Prakash",
  initial: "P",
  goal: "Become a Backend Developer",
  goalProgress: 64,
  daysRemaining: 148,
};

export const recommendation = {
  title: "Repair HTTP Fundamentals",
  description:
    "Your recent practice shows that HTTP concepts need some revision before moving further.",
  mastery: 55,
  confidence: 81,
  forgettingRisk: "Medium" as const,
  prerequisiteGap: "HTTP Fundamentals",
};

export const learningDna = [
  { label: "Mastery", value: "72%" },
  { label: "Confidence", value: "78%" },
  { label: "Forgetting Risk", value: "Medium" },
  { label: "Study Consistency", value: "84%" },
];

export type SkillLevel = "Strong" | "Developing" | "Needs Attention";

export const skills: { name: string; value: number; level: SkillLevel }[] = [
  { name: "Python", value: 82, level: "Strong" },
  { name: "SQL", value: 84, level: "Strong" },
  { name: "REST APIs", value: 55, level: "Developing" },
  { name: "Authentication", value: 38, level: "Needs Attention" },
  { name: "Docker", value: 21, level: "Needs Attention" },
];

export const recentActivity = [
  { title: "REST API Quiz", detail: "Score 48%", time: "2 hours ago" },
  { title: "SQL Practice", detail: "Score 86%", time: "Yesterday" },
  { title: "HTTP Fundamentals", detail: "Completed", time: "Yesterday" },
];
