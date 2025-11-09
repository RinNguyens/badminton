"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeftIcon, UsersIcon, LinkIcon } from "lucide-react";
import Link from "next/link";

export default function JoinGroupPage() {
  const { isSignedIn, user } = useUser();
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to join a group.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);

    if (!inviteCode.trim()) {
      setError("Invite code is required");
      setLoading(false);
      return;
    }

    try {
      // This will be replaced with actual Convex mutation
      // await joinGroup({ inviteCode: inviteCode.trim().toUpperCase() });

      // For now, simulate success/failure
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Simulate successful join (in real implementation, check if code exists)
      setSuccess(true);
      setInviteCode("");

      // Redirect after 2 seconds
      setTimeout(() => {
        router.push("/groups");
      }, 2000);

    } catch (error) {
      console.error("Error joining group:", error);
      setError("Invalid invite code. Please check and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    setInviteCode(value);
  };

  if (success) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-8">
        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <UsersIcon className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-green-600">Successfully Joined!</CardTitle>
            <CardDescription>
              You've been added to the group. Redirecting to your groups...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <div className="flex items-center text-sm text-muted-foreground mb-4">
          <ArrowLeftIcon className="w-4 h-4 mr-1" />
          Back to Groups
        </div>
        <h1 className="text-3xl font-bold tracking-tighter">Join Group</h1>
        <p className="text-muted-foreground">
          Enter an invite code to join an existing badminton group.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LinkIcon className="w-5 h-5" />
            Enter Invite Code
          </CardTitle>
          <CardDescription>
            Ask the group admin for the 8-character invite code.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="inviteCode">Invite Code *</Label>
              <Input
                id="inviteCode"
                type="text"
                placeholder="e.g., ABC12345"
                value={inviteCode}
                onChange={handleChange}
                maxLength={8}
                className="font-mono text-center text-lg tracking-wider"
                required
                disabled={loading}
              />
              <p className="text-sm text-muted-foreground">
                Invite codes are 8 characters long and contain only letters and numbers.
              </p>
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="bg-muted p-4 rounded-md">
              <h4 className="font-medium mb-2">Don't have an invite code?</h4>
              <p className="text-sm text-muted-foreground mb-3">
                Contact a group admin to get the invite code, or create your own group.
              </p>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm">
                  Create New Group
                </Button>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 p-4 rounded-md">
              <h4 className="font-medium text-blue-800 mb-2">How it works:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Group admins generate unique invite codes</li>
                <li>• Share the code with players you want to invite</li>
                <li>• Players enter the code here to join</li>
                <li>• Once joined, you can participate in sessions and matches</li>
              </ul>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" disabled={loading}>
                  Cancel
                </Button>
              <Button
                type="submit"
                disabled={loading || inviteCode.length !== 8}
                className="flex-1"
              >
                {loading ? "Joining..." : "Join Group"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}