"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlusIcon, UsersIcon, CopyIcon, CheckIcon, ShareIcon } from "lucide-react";

interface Group {
  _id: string;
  name: string;
  description?: string;
  inviteCode: string;
  memberCount: number;
  createdAt: number;
  membershipRole: "admin" | "member";
  joinedAt: number;
}

interface CreateGroupModalProps {
  onGroupCreated?: (group: Group) => void;
  trigger?: React.ReactNode;
}

export function CreateGroupModal({ onGroupCreated, trigger }: CreateGroupModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareUrlCopied, setShareUrlCopied] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [error, setError] = useState("");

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
      // const newGroup = await createGroup({
      //   name: formData.name,
      //   description: formData.description,
      // });

      // Mock group creation for now
      const newGroup: Group = {
        _id: "mock-group-" + Date.now(),
        name: formData.name,
        description: formData.description,
        inviteCode: "ABC12345",
        memberCount: 1,
        createdAt: Date.now(),
        membershipRole: "admin",
        joinedAt: Date.now(),
      };

      setCreatedGroup(newGroup);
      onGroupCreated?.(newGroup);
    } catch (error) {
      console.error("Error creating group:", error);
      setError("Failed to create group. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyInviteCode = async () => {
    if (createdGroup?.inviteCode) {
      try {
        await navigator.clipboard.writeText(createdGroup.inviteCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (error) {
        console.error("Failed to copy invite code:", error);
      }
    }
  };

  const copyShareUrl = async () => {
    if (createdGroup) {
      try {
        const shareUrl = `${window.location.origin}/groups/join?code=${createdGroup.inviteCode}`;
        await navigator.clipboard.writeText(shareUrl);
        setShareUrlCopied(true);
        setTimeout(() => setShareUrlCopied(false), 2000);
      } catch (error) {
        console.error("Failed to copy share URL:", error);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const resetForm = () => {
    setFormData({ name: "", description: "" });
    setError("");
    setCreatedGroup(null);
    setCopied(false);
    setShareUrlCopied(false);
    setOpen(false);
  };

  const defaultTrigger = (
    <Button>
      <PlusIcon className="w-4 h-4 mr-2" />
      Create Group
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        {!createdGroup ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UsersIcon className="w-5 h-5" />
                Create New Group
              </DialogTitle>
              <DialogDescription>
                Create a new badminton group and invite players to join.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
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
                    rows={3}
                    disabled={loading}
                  />
                </div>
                {error && (
                  <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                    {error}
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Creating..." : "Create Group"}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-green-600">
                <UsersIcon className="w-5 h-5" />
                Group Created Successfully!
              </DialogTitle>
              <DialogDescription>
                Your group "{createdGroup.name}" has been created successfully.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="text-center">
                <div className="text-4xl font-mono font-bold bg-muted px-4 py-2 rounded-lg inline-block">
                  {createdGroup.inviteCode}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Your group's invite code
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Share this group</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      onClick={copyInviteCode}
                      className="flex items-center gap-2"
                    >
                      {copied ? (
                        <>
                          <CheckIcon className="w-4 h-4" />
                          Code Copied!
                        </>
                      ) : (
                        <>
                          <CopyIcon className="w-4 h-4" />
                          Copy Code
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={copyShareUrl}
                      className="flex items-center gap-2"
                    >
                      {shareUrlCopied ? (
                        <>
                          <CheckIcon className="w-4 h-4" />
                          Link Copied!
                        </>
                      ) : (
                        <>
                          <ShareIcon className="w-4 h-4" />
                          Share Link
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="bg-muted p-3 rounded-md text-sm">
                  <p className="font-medium mb-1">How members can join:</p>
                  <ul className="text-muted-foreground space-y-1">
                    <li>• Share the invite code or link</li>
                    <li>• Players visit the join page</li>
                    <li>• They enter the code to join instantly</li>
                  </ul>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={resetForm} className="w-full">
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}