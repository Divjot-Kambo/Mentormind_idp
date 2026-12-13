import AppLayout from "../components/AppLayout";
import PlaceholderPage from "../components/PlaceholderPage";

type PlaceholderRoutePageProps = {
  moduleName: string;
};

export default function PlaceholderRoutePage({
  moduleName,
}: PlaceholderRoutePageProps) {
  return (
    <AppLayout>
      <PlaceholderPage moduleName={moduleName} />
    </AppLayout>
  );
}
