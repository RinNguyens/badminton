"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  UsersIcon,
  PlusIcon,
  TrophyIcon,
  CalendarDaysIcon,
  TargetIcon,
  SparklesIcon,
  CheckIcon,
  CopyIcon
} from "lucide-react";

interface Session {
  _id: string;
  name: string;
  description?: string;
  sessionDate: string;
  sessionTime: string;
  location?: string;
  sessionType: "singles" | "doubles" | "mixed";
  maxPlayers: number;
  minPlayers: number;
  status: "draft" | "voting" | "ready" | "in_progress" | "completed";
  votes: number;
  createdAt: number;
  groupName: string;
  creatorName: string;
  participants?: Array<{
    _id: string;
    name: string;
    avatarUrl?: string;
  }>;
}

interface CreateSessionModalProps {
  groupId: string;
  groupName: string;
  onSessionCreated?: (session: Session) => void;
  trigger?: React.ReactNode;
}

export function CreateSessionModal({
  groupId,
  groupName,
  onSessionCreated,
  trigger
}: CreateSessionModalProps) {
  const { isSignedIn, user } = useUser();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [createdSession, setCreatedSession] = useState<Session | null>(null);
  const [copied, setCopied] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sessionDate: "",
    sessionTime: "",
    location: "",
    sessionType: "doubles" as "singles" | "doubles" | "mixed",
    maxPlayers: 12,
    minPlayers: 6,
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      sessionDate: "",
      sessionTime: "",
      location: "",
      sessionType: "doubles",
      maxPlayers: 12,
      minPlayers: 6,
    });
    setCreatedSession(null);
    setCopied(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) return;

    setLoading(true);
    try {
      // This will be replaced with actual Convex mutation
      // const sessionId = await createSession({
      //   groupId,
      //   ...formData
      // });

      // Mock data for now
      const mockSession: Session = {
        _id: `session-${Date.now()}`,
        name: formData.name,
        description: formData.description,
        sessionDate: formData.sessionDate,
        sessionTime: formData.sessionTime,
        location: formData.location,
        sessionType: formData.sessionType,
        maxPlayers: formData.maxPlayers,
        minPlayers: formData.minPlayers,
        status: "draft",
        votes: 0,
        createdAt: Date.now(),
        groupName,
        creatorName: user?.fullName || user?.firstName || user?.username || "Unknown User",
        participants: [],
      };

      setCreatedSession(mockSession);
      onSessionCreated?.(mockSession);
    } catch (error) {
      console.error("Error creating session:", error);
    } finally {
      setLoading(false);
    }
  };

  const copyShareLink = async () => {
    if (createdSession) {
      const shareLink = `${window.location.origin}/groups/${groupId}/sessions/${createdSession._id}`;
      try {
        await navigator.clipboard.writeText(shareLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (error) {
        console.error("Failed to copy share link:", error);
      }
    }
  };

  const getDefaultName = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return `${groupName} - ${tomorrow.toLocaleDateString()}`;
  };

  if (!isSignedIn) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          {trigger || (
            <Button>
              <PlusIcon className="w-4 h-4 mr-2" />
              Create Session
            </Button>
          )}
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign In Required</DialogTitle>
            <DialogDescription>
              Please sign in to create a session.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <PlusIcon className="w-4 h-4 mr-2" />
            Create Session
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        {!createdSession ? (
          <>
            <DialogHeader className="pb-6 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="flex items-center gap-3 text-2xl">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <CalendarDaysIcon className="w-6 h-6 text-blue-600" />
                    </div>
                    Create New Session
                  </DialogTitle>
                  <DialogDescription className="mt-2 text-base">
                    Schedule a badminton session for <span className="font-medium text-foreground">{groupName}</span>
                  </DialogDescription>
                </div>
                <div className="hidden sm:block">
                  <div className="text-center p-3 bg-green-50 rounded-lg border">
                    <SparklesIcon className="w-5 h-5 text-green-600 mx-auto mb-1" />
                    <p className="text-xs text-green-700 font-medium">Smart Setup</p>
                  </div>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-8 py-6">
              {/* Session Name - Hero Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <Label className="text-lg font-semibold">Session Name</Label>
                </div>
                <Input
                  id="name"
                  placeholder={getDefaultName()}
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="text-lg h-12 px-4 border-2 focus:border-blue-500"
                  required
                />
                <p className="text-sm text-muted-foreground">
                  Give your session a memorable name that players will recognize
                </p>
              </div>

              {/* Schedule & Location */}
              <div className="space-y-6">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <Label className="text-lg font-semibold">Schedule & Location</Label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sessionDate" className="flex items-center gap-2 text-sm font-medium">
                      <CalendarIcon className="w-4 h-4" />
                      Date
                    </Label>
                    <Input
                      id="sessionDate"
                      type="date"
                      value={formData.sessionDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, sessionDate: e.target.value }))}
                      className="h-11"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sessionTime" className="flex items-center gap-2 text-sm font-medium">
                      <ClockIcon className="w-4 h-4" />
                      Start Time
                    </Label>
                    <Input
                      id="sessionTime"
                      type="time"
                      value={formData.sessionTime}
                      onChange={(e) => setFormData(prev => ({ ...prev, sessionTime: e.target.value }))}
                      className="h-11"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location" className="flex items-center gap-2 text-sm font-medium">
                    <MapPinIcon className="w-4 h-4" />
                    Location (Optional)
                  </Label>
                  <Input
                    id="location"
                    placeholder="e.g., Community Sports Center, Court #3"
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="h-11"
                  />
                </div>
              </div>

              {/* Game Configuration */}
              <div className="space-y-6">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <Label className="text-lg font-semibold">Game Configuration</Label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sessionType" className="text-sm font-medium">Game Type</Label>
                    <Select
                      value={formData.sessionType}
                      onValueChange={(value: "singles" | "doubles" | "mixed") =>
                        setFormData(prev => ({ ...prev, sessionType: value }))
                      }
                    >
                      <SelectTrigger className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="singles">🎯 Singles</SelectItem>
                        <SelectItem value="doubles">🤝 Doubles</SelectItem>
                        <SelectItem value="mixed">💑 Mixed Doubles</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minPlayers" className="text-sm font-medium">Min Players</Label>
                    <Input
                      id="minPlayers"
                      type="number"
                      min="2"
                      max={formData.maxPlayers}
                      value={formData.minPlayers}
                      onChange={(e) => setFormData(prev => ({ ...prev, minPlayers: parseInt(e.target.value) || 2 }))}
                      className="h-11"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maxPlayers" className="text-sm font-medium">Max Players</Label>
                    <Input
                      id="maxPlayers"
                      type="number"
                      min={formData.minPlayers}
                      max="20"
                      value={formData.maxPlayers}
                      onChange={(e) => setFormData(prev => ({ ...prev, maxPlayers: parseInt(e.target.value) || formData.minPlayers }))}
                      className="h-11"
                      required
                    />
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <UsersIcon className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-blue-900">Player Requirements</p>
                      <p className="text-sm text-blue-700">
                        Session will activate when <span className="font-semibold">{formData.minPlayers}</span> players join
                        <span className="mx-1">•</span>
                        Maximum capacity: <span className="font-semibold">{formData.maxPlayers}</span> players
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <Label className="text-lg font-semibold">Description (Optional)</Label>
                </div>
                <Textarea
                  id="description"
                  placeholder="Add details about this session... e.g., 'Beginner-friendly session focusing on doubles strategy' or 'Competitive matches for advanced players'"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="resize-none border-2 focus:border-blue-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="flex-1 h-12 text-base font-medium"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 h-12 text-base font-medium bg-blue-600 hover:bg-blue-700"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Creating Session...
                    </div>
                  ) : (
                    <>
                      <SparklesIcon className="w-4 h-4 mr-2" />
                      Create Session
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        ) : (
          // Success screen with sharing options
          <div className="space-y-6">
            <DialogHeader className="text-center pb-6 border-b">
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-green-100 rounded-full">
                  <TrophyIcon className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <DialogTitle className="text-2xl text-green-700">
                Session Created Successfully!
              </DialogTitle>
              <DialogDescription className="text-base mt-2">
                Your badminton session is ready for players to join
              </DialogDescription>
            </DialogHeader>

            <Card className="border-2 border-green-200 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <CardTitle className="text-xl flex items-center gap-2">
                      <SparklesIcon className="w-5 h-5 text-yellow-500" />
                      {createdSession.name}
                    </CardTitle>
                    {createdSession.description && (
                      <CardDescription className="text-sm">{createdSession.description}</CardDescription>
                    )}
                  </div>
                  <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                    Draft
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Session Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <CalendarIcon className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-blue-900">Date</p>
                      <p className="text-sm text-blue-700">
                        {new Date(createdSession.sessionDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <ClockIcon className="w-4 h-4 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-purple-900">Time</p>
                      <p className="text-sm text-purple-700">{createdSession.sessionTime}</p>
                    </div>
                  </div>

                  {createdSession.location && (
                    <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg sm:col-span-2">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <MapPinIcon className="w-4 h-4 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-orange-900">Location</p>
                        <p className="text-sm text-orange-700">{createdSession.location}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 p-3 bg-teal-50 rounded-lg sm:col-span-2">
                    <div className="p-2 bg-teal-100 rounded-lg">
                      <UsersIcon className="w-4 h-4 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-teal-900">Player Requirements</p>
                      <p className="text-sm text-teal-700">
                        {createdSession.minPlayers}-{createdSession.maxPlayers} players • Ready for voting
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Share Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <h4 className="font-semibold text-lg">Share with Group Members</h4>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-blue-900 flex items-center gap-2">
                    <CopyIcon className="w-4 h-4" />
                    Direct Session Link
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      value={`${window.location.origin}/groups/${groupId}/sessions/${createdSession._id}`}
                      readOnly
                      className="font-mono text-sm bg-white border-blue-200"
                    />
                    <Button
                      variant="outline"
                      onClick={copyShareLink}
                      disabled={copied}
                      className="px-4 border-blue-200 text-blue-700 hover:bg-blue-100"
                    >
                      {copied ? (
                        <div className="flex items-center gap-2">
                          <CheckIcon className="w-4 h-4" />
                          Copied!
                        </div>
                      ) : (
                        <CopyIcon className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-blue-600">
                    Share this link with group members so they can join your session
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <TargetIcon className="w-5 h-5 text-gray-600 mx-auto mb-1" />
                  <p className="text-xs font-medium text-gray-700">Game Type</p>
                  <p className="text-sm text-gray-900 capitalize">{createdSession.sessionType}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <CalendarDaysIcon className="w-5 h-5 text-gray-600 mx-auto mb-1" />
                  <p className="text-xs font-medium text-gray-700">Status</p>
                  <p className="text-sm text-gray-900">Ready for Players</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <UsersIcon className="w-5 h-5 text-gray-600 mx-auto mb-1" />
                  <p className="text-xs font-medium text-gray-700">Capacity</p>
                  <p className="text-sm text-gray-900">{createdSession.maxPlayers} players</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  resetForm();
                  setOpen(false);
                }}
                className="flex-1 h-12 text-base font-medium"
              >
                Close Window
              </Button>
              <Button
                onClick={() => {
                  window.location.href = `/groups/${groupId}/sessions`;
                }}
                className="flex-1 h-12 text-base font-medium bg-blue-600 hover:bg-blue-700"
              >
                <CalendarDaysIcon className="w-4 h-4 mr-2" />
                View All Sessions
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}