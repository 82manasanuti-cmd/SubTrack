import { Dashboard } from "@/components/dashboard";
import { initialSubscriptions } from "@/lib/data";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-end p-4">
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Sign Up</Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-grow w-full flex-col items-center justify-center">
        <Dashboard initialSubscriptions={initialSubscriptions} />
      </main>
    </div>
  );
}
