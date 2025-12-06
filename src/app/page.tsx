import { Dashboard } from "@/components/dashboard";
import { initialSubscriptions } from "@/lib/data";

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center">
      <Dashboard initialSubscriptions={initialSubscriptions} />
    </main>
  );
}
