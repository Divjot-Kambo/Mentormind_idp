export type NavItem = {
  label: string;
  path: string;
};

export const navItems: NavItem[] = [
  { label: "Dashboard", path: "/dashboard" },
  { label: "AimTracker", path: "/aimtracker" },
  { label: "Learning DNA", path: "/learning-dna" },
  { label: "Knowledge Graph", path: "/knowledge-graph" },
  { label: "AI Tutor", path: "/ai-tutor" },
  { label: "Quiz & Assessment", path: "/quiz" },
  { label: "Study Planner", path: "/planner" },
  { label: "Notes & Resources", path: "/resources" },
  { label: "Progress & Analytics", path: "/analytics" },
];
