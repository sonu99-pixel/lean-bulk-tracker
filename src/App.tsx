import { lazy, Suspense } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import Today from "./screens/Today";
import Plan from "./screens/Plan";
import SettingsScreen from "./screens/Settings";
import { useTheme } from "./hooks/useTheme";

const Progress = lazy(() => import("./screens/Progress"));
const Review = lazy(() => import("./screens/Review"));

const tabs = [
  { to: "/", label: "Today", icon: "M4 5h16v14H4z M4 9h16 M8 3v4 M16 3v4" },
  { to: "/progress", label: "Progress", icon: "M4 19h16 M6 16V9 M12 16V5 M18 16v-7" },
  { to: "/plan", label: "Plan", icon: "M6 4h12v16H6z M9 8h6 M9 12h6 M9 16h4" },
  { to: "/settings", label: "Settings", icon: "M12 9a3 3 0 100 6 3 3 0 000-6z M19 12a7 7 0 01-.1 1.2l2 1.5-2 3.4-2.3-.9a7 7 0 01-2 1.2L14.2 21H9.8l-.4-2.6a7 7 0 01-2-1.2l-2.3.9-2-3.4 2-1.5A7 7 0 015 12c0-.4 0-.8.1-1.2l-2-1.5 2-3.4 2.3.9a7 7 0 012-1.2L9.8 3h4.4l.4 2.6a7 7 0 012 1.2l2.3-.9 2 3.4-2 1.5c.1.4.1.8.1 1.2z" },
];

export default function App() {
  useTheme();
  return (
    <div className="min-h-full flex flex-col">
      <main className="flex-1 w-full max-w-[560px] mx-auto px-4 pt-4 safe-bottom">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/review" element={<Review />} />
            <Route path="/plan" element={<Plan />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="*" element={<Today />} />
          </Routes>
        </Suspense>
      </main>
      <nav aria-label="Main" className="fixed bottom-0 inset-x-0 bg-surface border-t border-line nav-safe">
        <ul className="max-w-[560px] mx-auto grid grid-cols-4">
          {tabs.map((t) => (
            <li key={t.to}>
              <NavLink
                to={t.to}
                end={t.to === "/"}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 h-16 text-[11px] font-semibold ${isActive ? "text-accent" : "text-muted"}`
                }
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={t.icon} />
                </svg>
                {t.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
