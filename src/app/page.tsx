'use client';

import { Dashboard } from "@/components/dashboard";
import { initialSubscriptions } from "@/lib/data";
import { useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { getAuth, signOut } from "firebase/auth";
import { Loader2 } from "lucide-react";


export default function Home() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const auth = getAuth();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleSignOut = () => {
    signOut(auth);
  }

  if (isUserLoading || !user) {
    return (
       <div className="flex min-h-screen w-full flex-col items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="relative">
      <div className="absolute top-4 right-4">
        <Button onClick={handleSignOut} variant="outline">Sign Out</Button>
      </div>
      <main className="flex min-h-screen w-full flex-col items-center justify-center">
        <Dashboard initialSubscriptions={initialSubscriptions} />
      </main>
    </div>
  );
}
