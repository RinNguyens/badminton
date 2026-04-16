"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CreateSessionModal } from "@/components/create-session-modal";
import {
  CalendarDaysIcon,
  ClockIcon,
  MapPinIcon,
  UsersIcon,
  PlusIcon,
  ArrowLeftIcon,
  TrophyIcon,
  EyeIcon
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";

export default function SessionsPage() {
  const { isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("upcoming");

  const groupId = params.groupId as Id<"groups">;

  // Get all sessions for the group
  const allSessions = useQuery(api.sessions.getGroupSessions, { groupId });
  const group = useQuery(api.groups.getGroupDetails, { groupId });

  const loading = allSessions === undefined || group === undefined;

  // Filter sessions by status
  const upcomingSessions = allSessions?.filter(s => s.status === "draft" || s.status === "voting" || s.status === "ready") || [];
  const activeSessions = allSessions?.filter(s => s.status === "in_progress") || [];
  const completedSessions = allSessions?.filter(s => s.status === "completed") || [];

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      draft: "secondary",
      voting: "secondary",
      ready: "default",
      in_progress: "default",
      completed: "outline"
    };

    const labels: Record<string, string> = {
      draft: "Draft",
      voting: "Open for Voting",
      ready: "Ready to Start",
      in_progress: "In Progress",
      completed: "Completed"
    };

    return (
      <Badge variant={variants[status] || "secondary"}>
        {labels[status] || status}
      </Badge>
    );
  };

  const renderSessionCard = (session: any) => (
    <Card key={session._id} className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <CardTitle className="text-lg">{session.name}</CardTitle>
              {getStatusBadge(session.status)}
            </div>
            {session.description && (
              <CardDescription>{session.description}</CardDescription>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <CalendarDaysIcon className="w-4 h-4 text-gray-500" />
            <span>{session.sessionDate}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <ClockIcon className="w-4 h-4 text-gray-500" />
            <span>{session.sessionTime}</span>
          </div>
          {session.location && (
            <div className="flex items-center gap-2 text-sm">
              <MapPinIcon className="w-4 h-4 text-gray-500" />
              <span>{session.location}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-sm">
            <UsersIcon className="w-4 h-4 text-gray-500" />
            <span>{session.sessionType}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>{session.votes} votes</span>
            <span>Min: {session.minPlayers} - Max: {session.maxPlayers} players</span>
            <span>Created by {session.creatorName}</span>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/groups/${groupId}/sessions/${session._id}`)}
            >
              <EyeIcon className="w-4 h-4 mr-2" />
              View
            </Button>
            {session.status === "ready" && (
              <Button
                size="sm"
                onClick={() => router.push(`/groups/${groupId}/sessions/${session._id}`)}
              >
                <TrophyIcon className="w-4 h-4 mr-2" />
                Start
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to view sessions.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Group Not Found</CardTitle>
            <CardDescription>
              The group doesn't exist or you don't have access to it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.back()}>
              <ArrowLeftIcon className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tighter">Sessions</h1>
            <p className="text-muted-foreground">
              {group.name} • {allSessions?.length || 0} total sessions
            </p>
          </div>
        </div>
        <CreateSessionModal
          groupId={groupId}
          groupName={group.name}
          trigger={
            <Button>
              <PlusIcon className="w-4 h-4 mr-2" />
              Create Session
            </Button>
          }
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upcoming">
            Upcoming ({upcomingSessions.length})
          </TabsTrigger>
          <TabsTrigger value="active">
            Active ({activeSessions.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedSessions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          {upcomingSessions.length > 0 ? (
            upcomingSessions.map(renderSessionCard)
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <CalendarDaysIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Upcoming Sessions</h3>
                <p className="text-gray-500 mb-4">
                  Create your first session to get started.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="active" className="space-y-4">
          {activeSessions.length > 0 ? (
            activeSessions.map(renderSessionCard)
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <TrophyIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Active Sessions</h3>
                <p className="text-gray-500">
                  Sessions that are currently in progress will appear here.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedSessions.length > 0 ? (
            completedSessions.map(renderSessionCard)
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <TrophyIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Completed Sessions</h3>
                <p className="text-gray-500">
                  Finished sessions and match results will appear here.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}