import { NavLink } from "react-router-dom";
import { navItems } from "../data/navigation";
import { student } from "../data/mockData";

type SidebarProps = {
  onNavigate?: () => void;
};

export default function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-cream-dim)]">
      <div className="flex items-center gap-2.5 px-6 py-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-tan-dark)] font-[var(--font-serif)] text-sm text-[var(--color-cream)]">
          M
        </div>
        <span className="font-[var(--font-serif)] text-[15px] text-[var(--color-ink)]">
          MentorMind AI
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                "block rounded-lg px-3.5 py-2.5 text-sm transition-colors",
                isActive
                  ? "bg-[var(--color-tan-tint)] text-[var(--color-ink)] font-medium"
                  : "text-[var(--color-ink-soft)] hover:bg-[var(--color-tan-tint)]/60",
              ].join(" ")
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[var(--color-border)] px-3 py-4">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            [
              "block rounded-lg px-3.5 py-2.5 text-sm transition-colors",
              isActive
                ? "bg-[var(--color-tan-tint)] text-[var(--color-ink)] font-medium"
                : "text-[var(--color-ink-soft)] hover:bg-[var(--color-tan-tint)]/60",
            ].join(" ")
          }
        >
          Settings
        </NavLink>

        <div className="mt-3 flex items-center gap-2.5 rounded-lg px-3.5 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-tan)] text-sm text-white">
            {student.initial}
          </div>
          <span className="text-sm text-[var(--color-ink)]">{student.name}</span>
        </div>
      </div>
    </aside>
  );
}
