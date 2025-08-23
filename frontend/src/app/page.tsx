"use client";

import { useUserProfile } from "@/components/hooks/useUserProfile";
import { CreateProfile } from "@/components/CreateProfile";
import { FullProfile } from "@/components/FullProfile";

export default function Home() {
  const { profile, isLoading } = useUserProfile();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen pt-20">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Loading...</h1>
          <p className="text-muted-foreground">Checking your profile...</p>
        </div>
      </div>
    );
  }

  // If user has a profile, show the home page
  if (profile) {
    return <FullProfile />;
  }

  // If user doesn't have a profile, show the create profile form
  return (
    <div className="flex flex-col items-center justify-center min-h-screen pt-20">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-4">Solana Instagram</h1>
        <p className="text-muted-foreground">Create your profile on the blockchain</p>
      </div>
      
      <CreateProfile />
    </div>
  );
}