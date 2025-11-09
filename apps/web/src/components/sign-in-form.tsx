"use client";

import { useState } from "react";
import { SignInButton, SignUpButton, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SignInForm() {
  const { isSignedIn } = useAuth();

  if (isSignedIn) {
    return null;
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Welcome to Badminton</CardTitle>
        <CardDescription>
          Sign in to manage groups, sessions, and matches
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <SignInButton mode="modal">
            <Button className="w-full">
              Sign In
            </Button>
          </SignInButton>
          <SignUpButton mode="modal">
            <Button variant="outline" className="w-full">
              Create Account
            </Button>
          </SignUpButton>
        </div>
        <p className="text-sm text-muted-foreground text-center">
          Sign in with Facebook or Google to get started
        </p>
      </CardContent>
    </Card>
  );
}