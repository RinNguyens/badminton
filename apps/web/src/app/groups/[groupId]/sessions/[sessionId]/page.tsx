"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
// import { useQuery } from "convex/react";
// import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CalendarDaysIcon,
  ClockIcon,
  MapPinIcon,
  UsersIcon,
  ArrowLeftIcon,
  TrophyIcon,
  TargetIcon,
  CheckIcon,
  UserPlusIcon,
  PlayIcon,
  EyeIcon,
  SettingsIcon,
  UserMinusIcon,
  SparklesIcon,
  CrownIcon,
  StarIcon
} from "lucide-react";
import { TeamGenerator } from "@/components/team-generator";
import { ConfirmedTeamsDisplay } from "@/components/confirmed-teams-display";
import { MatchSchedule } from "@/components/match-schedule";
import { SessionDebug } from "@/components/session-debug";

interface Participant {
  _id: string;
  name: string;
  avatarUrl?: string;
  eloRating: number;
  ranking: string;
  joinedAt: number;
  status: "voted" | "confirmed" | "declined";
}

interface Team {
  _id: string;
  teamName: string;
  teamNumber: number;
  players: Participant[];
  averageRating: number;
  createdAt: number;
}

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
  creatorId: string;
  participants: Participant[];
  teams?: Team[]; // Add teams to session interface
}

export default function SessionDetailsPage() {
  const { isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [teams, setTeams] = useState<any[]>([]);
  const [teamsConfirmed, setTeamsConfirmed] = useState(false);
  const [activeTab, setActiveTab] = useState("participants");

  const groupId = params.groupId as string;
  const sessionId = params.sessionId as string;

  // Load teams from Convex database (commented out for build)
  // const dbTeams = useQuery(api.teams.getTeamsForSession, sessionId ? (sessionId as any) : "skip");

  useEffect(() => {
    if (isSignedIn && groupId && sessionId) {
      fetchSessionDetails();
    }
  }, [isSignedIn, groupId, sessionId]);

  // Handle hash navigation separately to ensure it works after page load
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#matches') {
        setActiveTab('matches');
      }
    };

    const handleCustomEvent = () => {
      setActiveTab('matches');
    };

    // Check on initial load
    handleHashChange();

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('switchToMatchesTab', handleCustomEvent);

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('switchToMatchesTab', handleCustomEvent);
    };
  }, []);

  // Additional effect to ensure teams are loaded properly
  useEffect(() => {
    // Double-check for teams in case they were saved but not loaded initially
    if (sessionId && !teamsConfirmed && typeof window !== 'undefined') {
      const teamsData = localStorage.getItem(`session_teams_${sessionId}`);
      if (teamsData) {
        try {
          const parsed = JSON.parse(teamsData);
          if (parsed.sessionId === sessionId && parsed.teams && parsed.teams.length > 0) {
            console.log("Found teams in localStorage, updating state:", parsed.teams);
            setTeams(parsed.teams);
            setTeamsConfirmed(true);
          }
        } catch (error) {
          console.error("Error parsing teams data:", error);
        }
      }
    }
  }, [sessionId, teamsConfirmed]);

  // Update teams state when database teams are loaded (commented out for build)
  // useEffect(() => {
  //   if (dbTeams && dbTeams.length > 0) {
  //     console.log("Loaded teams from Convex database:", dbTeams);
  //     setTeams(dbTeams);
  //     setTeamsConfirmed(true);
  //
  //     // Update session status if teams are found
  //     if (session && session.status === "voting") {
  //       setSession(prev => prev ? {...prev, status: "ready"} : null);
  //     }
  //   }
  // }, [dbTeams, session]);

  const fetchSessionDetails = async () => {
    try {
      // This will be replaced with actual Convex query
      // const sessionData = await getSessionDetails(sessionId);

      // Mock data for now
      const mockSession: Session = {
        _id: sessionId,
        name: "Weekend Tournament",
        description: "Competitive doubles tournament with prizes for top teams. All skill levels welcome!",
        sessionDate: "2024-11-10",
        sessionTime: "14:00",
        location: "Community Sports Center, Court #1",
        sessionType: "doubles",
        maxPlayers: 12,
        minPlayers: 6,
        status: "voting",
        votes: 8,
        createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
        groupName: "Weekend Warriors",
        creatorName: "Alex Chen",
        creatorId: "user-1",
        participants: [
          {
            _id: "1",
            name: "Alex Chen",
            avatarUrl: "",
            eloRating: 1650,
            ranking: "Fairly Good",
            joinedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
            status: "confirmed",
          },
          {
            _id: "2",
            name: "Sarah Johnson",
            avatarUrl: "",
            eloRating: 1580,
            ranking: "Fairly Good",
            joinedAt: Date.now() - 1.5 * 24 * 60 * 60 * 1000,
            status: "confirmed",
          },
          {
            _id: "3",
            name: "Mike Zhang",
            avatarUrl: "",
            eloRating: 1420,
            ranking: "Average +",
            joinedAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
            status: "voted",
          },
          {
            _id: "4",
            name: "Emma Wilson",
            avatarUrl: "",
            eloRating: 1380,
            ranking: "Average +",
            joinedAt: Date.now() - 0.5 * 24 * 60 * 60 * 1000,
            status: "voted",
          },
          {
            _id: "5",
            name: "David Lee",
            avatarUrl: "",
            eloRating: 1250,
            ranking: "Average",
            joinedAt: Date.now() - 0.3 * 24 * 60 * 60 * 1000,
            status: "voted",
          },
          {
            _id: "6",
            name: "Lisa Wang",
            avatarUrl: "",
            eloRating: 1180,
            ranking: "Average",
            joinedAt: Date.now() - 0.1 * 24 * 60 * 60 * 1000,
            status: "voted",
          },
          {
            _id: "7",
            name: "Tom Anderson",
            avatarUrl: "",
            eloRating: 1320,
            ranking: "Average",
            joinedAt: Date.now() - 0.1 * 24 * 60 * 60 * 1000,
            status: "voted",
          },
          {
            _id: "8",
            name: "Jessica Brown",
            avatarUrl: "",
            eloRating: 1450,
            ranking: "Average +",
            joinedAt: Date.now() - 0.05 * 24 * 60 * 60 * 1000,
            status: "voted",
          },
        ],
      };

      setSession(mockSession);

      // TODO: Replace with actual Convex query to load teams from database
      // const savedTeams = await getTeamsForSession(sessionId);

      // TEMPORARY: Load teams from localStorage (simulating database fetch)
      // REMOVE THIS WHEN CONVEX IS PROPERLY INTEGRATED
      let savedTeams: any[] = [];
      if (typeof window !== 'undefined') {
        try {
          const teamsData = localStorage.getItem(`session_teams_${sessionId}`);
          console.log("Loading teams for session", sessionId, "from localStorage:", teamsData);
          if (teamsData) {
            const parsed = JSON.parse(teamsData);
            console.log("Parsed teams data:", parsed);
            if (parsed.sessionId === sessionId && parsed.teams) {
              savedTeams = parsed.teams;
              console.log("Setting teams state:", savedTeams);
              setTeams(savedTeams);
              setTeamsConfirmed(true);

              // Update session status based on teams presence
              if (mockSession.status === "voting") {
                mockSession.status = "ready";
                setSession({...mockSession, status: "ready"});
              }
            }
          }
        } catch (error) {
          console.error("Error loading saved teams:", error);
        }
      }

      console.log("Final teams state:", { teams: savedTeams, teamsConfirmed: savedTeams.length > 0 });
      console.log("Session ID:", sessionId, "Session teams key:", `session_teams_${sessionId}`);

      // Also check if session has teams from mock data
      if (mockSession.teams && mockSession.teams.length > 0) {
        setTeams(mockSession.teams);
        setTeamsConfirmed(true);
      }
    } catch (error) {
      console.error("Error fetching session details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = async () => {
    if (!isSignedIn || !session) return;

    setJoining(true);
    try {
      // This will be replaced with actual Convex mutation
      // await voteForSession(sessionId);

      // Mock update
      setSession(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          participants: [
            ...prev.participants,
            {
              _id: "current-user",
              name: user?.fullName || user?.firstName || user?.username || "You",
              avatarUrl: user?.imageUrl,
              eloRating: 1400,
              ranking: "Average +",
              joinedAt: Date.now(),
              status: "voted",
            },
          ],
          votes: prev.votes + 1,
        };
      });
    } catch (error) {
      console.error("Error joining session:", error);
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveSession = async () => {
    if (!isSignedIn || !session) return;

    setLeaving(true);
    try {
      // This will be replaced with actual Convex mutation
      // await cancelParticipation(sessionId);

      // Mock update
      setSession(prev => {
        if (!prev) return prev;
        const updatedParticipants = prev.participants.filter(
          p => p._id !== "current-user"
        );
        return {
          ...prev,
          participants: updatedParticipants,
          votes: prev.votes - 1,
        };
      });
    } catch (error) {
      console.error("Error leaving session:", error);
    } finally {
      setLeaving(false);
    }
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

  const isUserParticipating = () => {
    if (!session || !user) return false;
    return session.participants.some(p => p._id === "current-user");
  };

  const canJoinSession = () => {
    if (!session || !user) return false;
    return session.status === "voting" && !isUserParticipating() && session.participants.length < session.maxPlayers;
  };

  const canLeaveSession = () => {
    if (!session || !user) return false;
    return session.status === "voting" && isUserParticipating();
  };

  const isSessionCreator = () => {
    if (!session || !user) return false;
    return session.creatorId === "user-1"; // Mock check, would use actual user ID
  };

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to view session details.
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
          <div className="h-64 bg-gray-200 rounded mb-6"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Session Not Found</CardTitle>
            <CardDescription>
              The session you're looking for doesn't exist or you don't have access to it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.back()}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="flex items-center gap-2 mb-4"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Sessions
        </Button>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold tracking-tighter flex items-center gap-2">
                {getSessionTypeIcon(session.sessionType)}
                {session.name}
              </h1>
              {getStatusBadge(session.status)}
              {isSessionCreator() && (
                <Badge variant="secondary" className="text-xs">
                  <CrownIcon className="w-3 h-3 mr-1" />
                  Creator
                </Badge>
              )}
            </div>
            {session.description && (
              <p className="text-muted-foreground text-lg">{session.description}</p>
            )}
            <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
              <span>Created by {session.creatorName}</span>
              <span>•</span>
              <span>{new Date(session.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <div className="flex gap-2">
            {canJoinSession() && (
              <Button
                onClick={handleJoinSession}
                disabled={joining}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {joining ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Joining...
                  </div>
                ) : (
                  <>
                    <UserPlusIcon className="w-4 h-4 mr-2" />
                    Join Session
                  </>
                )}
              </Button>
            )}
            {canLeaveSession() && (
              <Button
                variant="outline"
                onClick={handleLeaveSession}
                disabled={leaving}
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                {leaving ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                    Leaving...
                  </div>
                ) : (
                  <>
                    <UserMinusIcon className="w-4 h-4 mr-2" />
                    Leave Session
                  </>
                )}
              </Button>
            )}
            {session.status === "ready" && isSessionCreator() && (
              <Button className="bg-green-600 hover:bg-green-700">
                <PlayIcon className="w-4 h-4 mr-2" />
                Start Session
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Session Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="p-6 text-center">
            <CalendarDaysIcon className="w-8 h-8 mx-auto mb-3 text-blue-600" />
            <div className="text-2xl font-bold">{new Date(session.sessionDate).toLocaleDateString()}</div>
            <div className="text-sm text-muted-foreground">Session Date</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <ClockIcon className="w-8 h-8 mx-auto mb-3 text-green-600" />
            <div className="text-2xl font-bold">{session.sessionTime}</div>
            <div className="text-sm text-muted-foreground">Start Time</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <UsersIcon className="w-8 h-8 mx-auto mb-3 text-purple-600" />
            <div className="text-2xl font-bold">{session.participants.length}/{session.maxPlayers}</div>
            <div className="text-sm text-muted-foreground">Players Joined</div>
          </CardContent>
        </Card>
      </div>

      {/* Location Card */}
      {session.location && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPinIcon className="w-5 h-5 text-orange-600" />
              Location
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg">{session.location}</p>
          </CardContent>
        </Card>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="participants" className="flex items-center gap-2">
            <UsersIcon className="w-4 h-4" />
            Participants ({session.participants.length})
          </TabsTrigger>
          <TabsTrigger value="teams" className="flex items-center gap-2">
            <TargetIcon className="w-4 h-4" />
            Teams
          </TabsTrigger>
          <TabsTrigger value="matches" className="flex items-center gap-2">
            <TrophyIcon className="w-4 h-4" />
            Matches
          </TabsTrigger>
        </TabsList>

        <TabsContent value="participants" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UsersIcon className="w-5 h-5" />
                Session Participants
              </CardTitle>
              <CardDescription>
                Players who have joined this session. Minimum {session.minPlayers} players required to start.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {session.participants.length === 0 ? (
                <div className="text-center py-12">
                  <UsersIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Participants Yet</h3>
                  <p className="text-muted-foreground mb-6">
                    Be the first to join this session!
                  </p>
                  {canJoinSession() && (
                    <Button onClick={handleJoinSession} disabled={joining}>
                      <UserPlusIcon className="w-4 h-4 mr-2" />
                      Join Session
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {session.participants.map((participant) => (
                    <div
                      key={participant._id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={participant.avatarUrl} alt={participant.name} />
                          <AvatarFallback>
                            {participant.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{participant.name}</h4>
                            {participant._id === session.creatorId && (
                              <Badge variant="secondary" className="text-xs">
                                <CrownIcon className="w-3 h-3 mr-1" />
                                Creator
                              </Badge>
                            )}
                            <Badge
                              variant={participant.status === "confirmed" ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {participant.status === "confirmed" ? "Confirmed" : "Joined"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Joined {new Date(participant.joinedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2">
                          {participant.eloRating && (
                            <>
                              <span className="font-bold text-lg">{participant.eloRating}</span>
                              <Badge variant="outline" className="text-xs">
                                {participant.ranking}
                              </Badge>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {session.participants.length >= session.minPlayers && session.participants.length < session.maxPlayers && (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckIcon className="w-5 h-5 text-green-600" />
                    <span className="text-green-700 font-medium">
                      Session has enough players to start! ({session.participants.length}/{session.minPlayers})
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="teams" className="space-y-4">
          {(() => {
            console.log("Teams tab render:", { teamsConfirmed, teamsLength: teams.length, teams });
            return teamsConfirmed && teams.length > 0;
          })() ? (
            <ConfirmedTeamsDisplay
              teams={teams}
              sessionType={session.sessionType}
              sessionId={sessionId}
              groupId={groupId}
              isCreator={isSessionCreator()}
              sessionDetails={{
                sessionDate: session.sessionDate,
                sessionTime: session.sessionTime,
                location: session.location,
              }}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TargetIcon className="w-5 h-5" />
                  Teams
                </CardTitle>
                <CardDescription>
                  Generate balanced teams for competitive matches.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Debug Component - Only show in development */}
                {process.env.NODE_ENV === "development" && (
                  <SessionDebug sessionId={sessionId} />
                )}
                <TeamGenerator
                  sessionId={sessionId}
                  sessionType={session.sessionType}
                  participants={session.participants}
                  onTeamsGenerated={(newTeams) => {
                    setTeams(newTeams);
                    setTeamsConfirmed(true);
                    // Update session status to "ready"
                    setSession(prev => prev ? {...prev, status: "ready"} : null);
                  }}
                  isCreator={isSessionCreator()}
                />
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="matches" className="space-y-4">
          <MatchSchedule
            teams={teams}
            sessionDetails={{
              sessionDate: session.sessionDate,
              sessionTime: session.sessionTime,
              location: session.location,
            }}
            sessionId={sessionId}
            isCreator={isSessionCreator()}
            onMatchesGenerated={(newMatches) => {
              // Update teams state if needed
              console.log("Matches generated:", newMatches);
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}