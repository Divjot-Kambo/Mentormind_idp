import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import PlaceholderRoutePage from "./pages/PlaceholderRoutePage";
import AuthPlaceholderPage from "./pages/AuthPlaceholderPage";
import AimTrackerPage from "./pages/AimTrackerPage";
import AITutorPage from "./pages/AITutorPage";
import NotesResourcesPage from "./pages/NotesResourcesPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/forgot-password"
        element={<AuthPlaceholderPage moduleName="Forgot Password" />}
      />
      <Route
        path="/create-account"
        element={<AuthPlaceholderPage moduleName="Create Account" />}
      />

      <Route path="/dashboard" element={<DashboardPage />} />

      <Route
        path="/aimtracker"
        element={<AimTrackerPage />}
      />
      <Route
        path="/learning-dna"
        element={<PlaceholderRoutePage moduleName="Learning DNA" />}
      />
      <Route
        path="/knowledge-graph"
        element={<PlaceholderRoutePage moduleName="Knowledge Graph" />}
      />
      <Route
        path="/ai-tutor"
        element={<AITutorPage />}
      />
      <Route
        path="/quiz"
        element={<PlaceholderRoutePage moduleName="Quiz & Assessment" />}
      />
      <Route
        path="/planner"
        element={<PlaceholderRoutePage moduleName="Study Planner" />}
      />
      <Route
        path="/resources"
        element={<NotesResourcesPage />}
      />
      <Route
        path="/analytics"
        element={<PlaceholderRoutePage moduleName="Progress & Analytics" />}
      />
      <Route
        path="/settings"
        element={<PlaceholderRoutePage moduleName="Settings" />}
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
