import { AppHeader } from "@/components/app-header";
import { ChartEditor } from "@/components/chart-editor";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <AppHeader />
      <main className="flex-1 flex flex-col">
        <ChartEditor />
      </main>
    </div>
  );
}
