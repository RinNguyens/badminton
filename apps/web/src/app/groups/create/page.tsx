"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeftIcon, UsersIcon } from "lucide-react";
import Link from "next/link";

export default function CreateGroupPage() {
  const { isSignedIn, user } = useUser();
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to create a group.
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

    if (!formData.name.trim()) {
      setError("Group name is required");
      setLoading(false);
      return;
    }

    try {
      // This will be replaced with actual Convex mutation
      // await createGroup({
      //   name: formData.name,
      //   description: formData.description,
      // });

      // For now, simulate success
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Redirect to groups page
      router.push("/groups");
    } catch (error) {
      console.error("Error creating group:", error);
      setError("Failed to create group. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <div className="flex items-center text-sm text-muted-foreground mb-4">
          <ArrowLeftIcon className="w-4 h-4 mr-1" />
          Back to Groups
        </div>
        <h1 className="text-3xl font-bold tracking-tighter">Create Group</h1>
        <p className="text-muted-foreground">
          Create a new badminton group and invite players to join.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UsersIcon className="w-5 h-5" />
            Group Details
          </CardTitle>
          <CardDescription>
            Enter the details for your new badminton group.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Group Name *</Label>
              <Input
                id="name"
                name="name"
                type="text"
                placeholder="e.g., Weekend Warriors Badminton"
                value={formData.name}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Describe your group's playing style, skill level, schedule, etc."
                value={formData.description}
                onChange={handleChange}
                rows={4}
                disabled={loading}
              />
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="bg-muted p-4 rounded-md">
              <h4 className="font-medium mb-2">What happens next?</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Your group will be created with a unique invite code</li>
                <li>• You'll be added as the group admin</li>
                <li>• Share the invite code with others to let them join</li>
                <li>• Start creating sessions and organizing matches</li>
              </ul>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" disabled={loading}>
                  Cancel
                </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Creating..." : "Create Group"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}