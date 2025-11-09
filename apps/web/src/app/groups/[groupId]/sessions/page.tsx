"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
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
  TargetIcon,
  EyeIcon,
  SparklesIcon,
  FilterIcon
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

export default function SessionsPage() {
  const { isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupInfo, setGroupInfo] = useState({ name: "", membershipRole: "member" });
  const [activeTab, setActiveTab] = useState("upcoming");

  const groupId = params.groupId as string;

  useEffect(() => {
    if (isSignedIn && groupId) {
      fetchSessions();
    }
  }, [isSignedIn, groupId]);

  const fetchSessions = async () => {
    try {
      // This will be replaced with actual Convex queries
      // const [sessionsData, groupData] = await Promise.all([
      //   getGroupSessions({ groupId }),
      //   getGroupDetails({ groupId })
      // ]);

      // Mock data for now
      const mockSessions: Session[] = [
        {
          _id: "session-1",
          name: "Weekend Tournament",
          description: "Competitive doubles tournament with prizes",
          sessionDate: "2024-11-10",
          sessionTime: "14:00",
          location: "Community Sports Center, Court #1",
          sessionType: "doubles",
          maxPlayers: 12,
          minPlayers: 6,
          status: "ready",
          votes: 8,
          createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
          groupName: "Weekend Warriors",
          creatorName: "Alex Chen",
          participants: [
            { _id: "1", name: "Alex Chen" },
            { _id: "2", name: "Sarah Johnson" },
            { _id: "3", name: "Mike Zhang" },
            { _id: "4", name: "Emma Wilson" },
            { _id: "5", name: "David Lee" },
            { _id: "6", name: "Lisa Wang" },
            { _id: "7", name: "Tom Anderson" },
            { _id: "8", name: "Jessica Brown" },
          ],
        },
        {
          _id: "session-2",
          name: "Casual Tuesday Practice",
          description: "Relaxed practice session for all skill levels",
          sessionDate: "2024-11-12",
          sessionTime: "18:30",
          location: "School Gym, Court #2",
          sessionType: "mixed",
          maxPlayers: 10,
          minPlayers: 4,
          status: "voting",
          votes: 5,
          createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
          groupName: "Weekend Warriors",
          creatorName: "Sarah Johnson",
          participants: [
            { _id: "1", name: "Sarah Johnson" },
            { _id: "2", name: "Mike Zhang" },
            { _id: "3", name: "Emma Wilson" },
            { _id: "4", name: "David Lee" },
            { _id: "5", name: "Lisa Wang" },
          ],
        },
        {
          _id: "session-3",
          name: "Beginner Friendly Session",
          description: "Perfect for new players to learn and practice",
          sessionDate: "2024-11-08",
          sessionTime: "16:00",
          location: "Community Center, Court #3",
          sessionType: "singles",
          maxPlayers: 8,
          minPlayers: 4,
          status: "completed",
          votes: 6,
          createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
          groupName: "Weekend Warriors",
          creatorName: "Emma Wilson",
          participants: [
            { _id: "1", name: "Emma Wilson" },
            { _id: "2", name: "David Lee" },
            { _id: "3", name: "Lisa Wang" },
            { _id: "4", name: "Tom Anderson" },
            { _id: "5", name: "Jessica Brown" },
            { _id: "6", name: "Kevin Davis" },
          ],
        },
      ];

      setSessions(mockSessions);
      setGroupInfo({
        name: "Weekend Warriors",
        membershipRole: "admin"
      });
    } catch (error) {
      console.error("Error fetching sessions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSessionCreated = (newSession: Session) => {
    setSessions(prev => [newSession, ...prev]);
  };

  const getStatusBadge = (status: Session["status"]) => {
    const variants = {
      draft: "outline" as const,
      voting: "secondary" as const,
      ready: "default" as const,
      in_progress: "default" as const,
      completed: "outline" as const,
    };

    const colors = {
      draft: "text-gray-600 bg-gray-50 border-gray-200",
      voting: "text-blue-600 bg-blue-50 border-blue-200",
      ready: "text-green-600 bg-green-50 border-green-200",
      in_progress: "text-orange-600 bg-orange-50 border-orange-200",
      completed: "text-purple-600 bg-purple-50 border-purple-200",
    };

    const labels = {
      draft: "Draft",
      voting: "Open for Voting",
      ready: "Ready to Start",
      in_progress: "In Progress",
      completed: "Completed",
    };

    return (
      <Badge
        variant={variants[status]}
        className={colors[status]}
      >
        {labels[status]}
      </Badge>
    );
  };

  const getSessionTypeIcon = (type: Session["sessionType"]) => {
    switch (type) {
      case "singles":
        return "🎯";
      case "doubles":
        return "🤝";
      case "mixed":
        return "💑";
      default:
        return "🏸";
    }
  };

  const isSessionUpcoming = (sessionDate: string, status: Session["status"]) => {
    const sessionDateObj = new Date(sessionDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return sessionDateObj >= today && status !== "completed";
  };

  const upcomingSessions = sessions.filter(session => isSessionUpcoming(session.sessionDate, session.status));
  const pastSessions = sessions.filter(session => !isSessionUpcoming(session.sessionDate, session.status));

  const displaySessions = activeTab === "upcoming" ? upcomingSessions : pastSessions;

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to view group sessions.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => router.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tighter">Sessions</h1>
              <p className="text-muted-foreground">
                Manage badminton sessions for {groupInfo.name}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {groupInfo.membershipRole === "admin" && (
              <CreateSessionModal
                groupId={groupId}
                groupName={groupInfo.name}
                onSessionCreated={handleSessionCreated}
              />
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 text-center">
              <CalendarDaysIcon className="w-8 h-8 mx-auto mb-2 text-blue-600" />
              <div className="text-2xl font-bold">{upcomingSessions.length}</div>
              <div className="text-sm text-muted-foreground">Upcoming Sessions</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <UsersIcon className="w-8 h-8 mx-auto mb-2 text-green-600" />
              <div className="text-2xl font-bold">
                {sessions.reduce((sum, s) => sum + (s.participants?.length || 0), 0)}
              </div>
              <div className="text-sm text-muted-foreground">Total Participants</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <TrophyIcon className="w-8 h-8 mx-auto mb-2 text-purple-600" />
              <div className="text-2xl font-bold">{pastSessions.length}</div>
              <div className="text-sm text-muted-foreground">Completed Sessions</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <SparklesIcon className="w-8 h-8 mx-auto mb-2 text-orange-600" />
              <div className="text-2xl font-bold">
                {sessions.filter(s => s.status === "ready").length}
              </div>
              <div className="text-sm text-muted-foreground">Ready to Start</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Sessions List */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="upcoming" className="flex items-center gap-2">
            <CalendarDaysIcon className="w-4 h-4" />
            Upcoming ({upcomingSessions.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="flex items-center gap-2">
            <TrophyIcon className="w-4 h-4" />
            Past ({pastSessions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {displaySessions.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <CalendarDaysIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  {activeTab === "upcoming" ? "No Upcoming Sessions" : "No Past Sessions"}
                </h3>
                <p className="text-muted-foreground mb-6">
                  {activeTab === "upcoming"
                    ? "Create your first session to get started with badminton matches."
                    : "Completed sessions will appear here once played."
                  }
                </p>
                {activeTab === "upcoming" && groupInfo.membershipRole === "admin" && (
                  <CreateSessionModal
                    groupId={groupId}
                    groupName={groupInfo.name}
                    onSessionCreated={handleSessionCreated}
                  />
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {displaySessions.map((session) => (
                <Card key={session._id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <CardTitle className="text-xl flex items-center gap-2">
                            {getSessionTypeIcon(session.sessionType)}
                            {session.name}
                          </CardTitle>
                          {getStatusBadge(session.status)}
                        </div>
                        {session.description && (
                          <CardDescription>{session.description}</CardDescription>
                        )}
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Created by {session.creatorName}</span>
                          <span>•</span>
                          <span>{new Date(session.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.location.href = `/groups/${groupId}/sessions/${session._id}`}
                        >
                          <EyeIcon className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="flex items-center gap-2">
                        <CalendarDaysIcon className="w-4 h-4 text-blue-600" />
                        <div>
                          <p className="text-sm font-medium">Date</p>
                          <p className="text-sm">{new Date(session.sessionDate).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <ClockIcon className="w-4 h-4 text-green-600" />
                        <div>
                          <p className="text-sm font-medium">Time</p>
                          <p className="text-sm">{session.sessionTime}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPinIcon className="w-4 h-4 text-orange-600" />
                        <div>
                          <p className="text-sm font-medium">Location</p>
                          <p className="text-sm truncate">{session.location || "TBD"}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <UsersIcon className="w-4 h-4 text-purple-600" />
                        <div>
                          <p className="text-sm font-medium">Players</p>
                          <p className="text-sm">{session.participants?.length || 0}/{session.maxPlayers}</p>
                        </div>
                      </div>
                    </div>

                    {/* Participants Preview */}
                    {session.participants && session.participants.length > 0 && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="flex items-center justify-between">
                          <div className="flex -space-x-2">
                            {session.participants.slice(0, 6).map((participant) => (
                              <Avatar key={participant._id} className="w-8 h-8 border-2 border-background">
                                <AvatarImage src={participant.avatarUrl} alt={participant.name} />
                                <AvatarFallback className="text-xs">
                                  {participant.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                            ))}
                            {session.participants.length > 6 && (
                              <div className="w-8 h-8 rounded-full bg-muted border-2 border-background flex items-center justify-center">
                                <span className="text-xs font-medium">+{session.participants.length - 6}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">
                              {session.votes}/{session.minPlayers} joined
                            </span>
                            {session.votes >= session.minPlayers && (
                              <Badge variant="secondary" className="text-green-700 bg-green-50 border-green-200">
                                Ready to Start
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}