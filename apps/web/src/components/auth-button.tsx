"use client";

import { useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function AuthButton() {
  const { signOut } = useClerk();

  return (
    <Button
      variant="outline"
      onClick={() => signOut()}
    >
      Sign Out
    </Button>
  );
}