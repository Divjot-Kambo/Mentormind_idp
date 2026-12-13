import { useNavigate } from "react-router-dom";
import PlaceholderPage from "../components/PlaceholderPage";

type AuthPlaceholderPageProps = {
  moduleName: string;
};

export default function AuthPlaceholderPage({
  moduleName,
}: AuthPlaceholderPageProps) {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-cream)]">
      <div className="flex-1">
        <PlaceholderPage moduleName={moduleName} />
      </div>
      <div className="pb-10 text-center">
        <button
          type="button"
          onClick={() => navigate("/login")}
          className="text-sm font-medium text-[var(--color-tan-dark)] hover:underline"
        >
          Back to login
        </button>
      </div>
    </div>
  );
}
