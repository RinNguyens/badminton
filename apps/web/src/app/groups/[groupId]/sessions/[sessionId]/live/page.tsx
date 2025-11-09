"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  PlayIcon,
  PauseIcon,
  SquareIcon,
  TrophyIcon,
  UsersIcon,
  ClockIcon,
  TargetIcon,
  RefreshCwIcon,
  MapPinIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  FlagIcon,
  EyeIcon,
  CrownIcon,
  ActivityIcon
} from "lucide-react";

interface Player {
  _id: string;
  name: string;
  avatarUrl?: string;
  eloRating: number;
  ranking: string;
}

interface Team {
  _id: string;
  teamName: string;
  teamNumber: number;
  players: Player[];
  averageRating: number;
  createdAt: number;
}

interface Match {
  _id: string;
  team1: Team;
  team2: Team;
  courtNumber: number;
  scheduledTime: Date;
  status: "scheduled" | "in_progress" | "completed" | "paused";
  team1Score: number;
  team2Score: number;
  startTime?: Date;
  endTime?: Date;
  currentGame: number;
  totalGames: number;
}

export default function LiveSessionPage() {
  const { isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("live");
  const [sessionStatus, setSessionStatus] = useState<"warmup" | "active" | "completed">("warmup");

  const groupId = params.groupId as string;
  const sessionId = params.sessionId as string;

  useEffect(() => {
    if (isSignedIn && sessionId) {
      fetchLiveSessionData();
    }

    // Set up WebSocket or polling for real-time updates
    const interval = setInterval(() => {
      if (sessionStatus === "active") {
        // Poll for live score updates
        fetchLiveSessionData();
      }
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, [isSignedIn, sessionId, sessionStatus]);

  const fetchLiveSessionData = async () => {
    try {
      // This will be replaced with actual Convex queries
      // const sessionData = await getSessionWithLiveScores(sessionId);

      // Mock data for now
      const mockSession = {
        _id: sessionId,
        name: "Weekend Tournament",
        sessionDate: "2024-11-10",
        sessionTime: "14:00",
        location: "Community Sports Center, Court #1",
        sessionType: "doubles",
        status: "in_progress",
        teams: [
          {
            _id: "team-1",
            teamName: "Team A",
            teamNumber: 1,
            players: [
              { _id: "1", name: "Alex Chen", eloRating: 1650, ranking: "Fairly Good", avatarUrl: "" },
              { _id: "2", name: "Sarah Johnson", eloRating: 1580, ranking: "Fairly Good", avatarUrl: "" }
            ],
            averageRating: 1615,
            createdAt: Date.now()
          },
          {
            _id: "team-2",
            teamName: "Team B",
            teamNumber: 2,
            players: [
              { _id: "3", name: "Mike Zhang", eloRating: 1420, ranking: "Average +", avatarUrl: "" },
              { _id: "4", name: "Emma Wilson", eloRating: 1380, ranking: "Average +", avatarUrl: "" }
            ],
            averageRating: 1400,
            createdAt: Date.now()
          }
        ]
      };

      const mockMatches: Match[] = [
        {
          _id: "match-1",
          team1: mockSession.teams[0],
          team2: mockSession.teams[1],
          courtNumber: 1,
          scheduledTime: new Date(),
          status: "in_progress",
          team1Score: 21,
          team2Score: 18,
          currentGame: 1,
          totalGames: 3
        }
      ];

      setSession(mockSession);
      setTeams(mockSession.teams);
      setMatches(mockMatches);
      setSessionStatus("active");
    } catch (error) {
      console.error("Error fetching live session data:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateScore = (matchId: string, team: "team1" | "team2", increment: number) => {
    setMatches(prev => prev.map(match => {
      if (match._id === matchId) {
        const updatedMatch = { ...match };
        const scoreKey = team === "team1" ? "team1Score" : "team2Score";
        updatedMatch[scoreKey] = Math.max(0, updatedMatch[scoreKey] + increment);

        // Check if game is won
        if (updatedMatch[scoreKey] >= 21) {
          updatedMatch.currentGame++;
          // Reset scores for next game if not final
          if (updatedMatch.currentGame <= updatedMatch.totalGames) {
            updatedMatch.team1Score = 0;
            updatedMatch.team2Score = 0;
          }
        }

        return updatedMatch;
      }
      return match;
    }));
  };

  const startMatch = (matchId: string) => {
    setMatches(prev => prev.map(match =>
      match._id === matchId
        ? { ...match, status: "in_progress", startTime: new Date() }
        : match
    ));
    setSessionStatus("active");
  };

  const pauseMatch = (matchId: string) => {
    setMatches(prev => prev.map(match =>
      match._id === matchId
        ? { ...match, status: "paused" }
        : match
    ));
  };

  const completeMatch = (matchId: string) => {
    setMatches(prev => prev.map(match =>
      match._id === matchId
        ? { ...match, status: "completed", endTime: new Date() }
        : match
    ));
  };

  const isMatchActive = (match: Match) => {
    return match.status === "in_progress";
  };

  const getMatchStatusBadge = (status: Match["status"]) => {
    const variants = {
      scheduled: "outline" as const,
      in_progress: "default" as const,
      paused: "secondary" as const,
      completed: "outline" as const,
    };

    const colors = {
      scheduled: "text-gray-600 bg-gray-50 border-gray-200",
      in_progress: "text-green-600 bg-green-50 border-green-200 animate-pulse",
      paused: "text-yellow-600 bg-yellow-50 border-yellow-200",
      completed: "text-blue-600 bg-blue-50 border-blue-200",
    };

    const labels = {
      scheduled: "Scheduled",
      in_progress: "Live",
      paused: "Paused",
      completed: "Completed",
    };

    return (
      <Badge variant={variants[status]} className={colors[status]}>
        {labels[status]}
      </Badge>
    );
  };

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to view live session scoring.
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
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Session Not Found</CardTitle>
            <CardDescription>
              The live session doesn't exist or hasn't started yet.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const activeMatches = matches.filter(m => m.status === "in_progress");
  const completedMatches = matches.filter(m => m.status === "completed");

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <ActivityIcon className="w-8 h-8 text-green-600" />
              <h1 className="text-3xl font-bold tracking-tighter">Live Session</h1>
              {sessionStatus === "active" && (
                <Badge variant="default" className="bg-green-600 animate-pulse">
                  <ActivityIcon className="w-3 h-3 mr-1" />
                  LIVE
                </Badge>
              )}
            </div>
            <p className="text-xl font-semibold">{session.name}</p>
            <p className="text-muted-foreground">
              {session.sessionDate} at {session.sessionTime} • {session.location}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.back()}>
              Exit Live Session
            </Button>
            {sessionStatus === "active" && (
              <Button variant="destructive" onClick={() => setSessionStatus("completed")}>
                <SquareIcon className="w-4 h-4 mr-2" />
                End Session
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Session Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-4 text-center">
            <TrophyIcon className="w-8 h-8 mx-auto mb-2 text-yellow-600" />
            <div className="text-2xl font-bold">{completedMatches.length}</div>
            <div className="text-sm text-muted-foreground">Completed Matches</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <TargetIcon className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <div className="text-2xl font-bold">{activeMatches.length}</div>
            <div className="text-sm text-muted-foreground">Active Matches</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <UsersIcon className="w-8 h-8 mx-auto mb-2 text-blue-600" />
            <div className="text-2xl font-bold">{teams.length * 2}</div>
            <div className="text-sm text-muted-foreground">Total Players</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <ClockIcon className="w-8 h-8 mx-auto mb-2 text-purple-600" />
            <div className="text-2xl font-bold">2:30</div>
            <div className="text-sm text-muted-foreground">Session Duration</div>
          </CardContent>
        </Card>
      </div>

      {/* Live Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="live" className="flex items-center gap-2">
            <ActivityIcon className="w-4 h-4" />
            Live Scoring
          </TabsTrigger>
          <TabsTrigger value="teams" className="flex items-center gap-2">
            <UsersIcon className="w-4 h-4" />
            Teams
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="flex items-center gap-2">
            <TrophyIcon className="w-4 h-4" />
            Leaderboard
          </TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="space-y-4">
          {matches.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <TargetIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Matches Scheduled</h3>
                <p className="text-muted-foreground mb-6">
                  Generate matches to start the live scoring session.
                </p>
                <Button className="bg-green-600 hover:bg-green-700">
                  <PlayIcon className="w-4 h-4 mr-2" />
                  Generate Matches
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {matches.map((match) => (
                <Card key={match._id} className={`${
                  match.status === "in_progress" ? "border-green-200 bg-green-50" : ""
                }`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CardTitle className="text-xl">Match on Court {match.courtNumber}</CardTitle>
                        {getMatchStatusBadge(match.status)}
                      </div>
                      <div className="flex gap-2">
                        {match.status === "scheduled" && (
                          <Button
                            size="sm"
                            onClick={() => startMatch(match._id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <PlayIcon className="w-4 h-4 mr-1" />
                            Start
                          </Button>
                        )}
                        {match.status === "in_progress" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => pauseMatch(match._id)}
                            >
                              <PauseIcon className="w-4 h-4 mr-1" />
                              Pause
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => completeMatch(match._id)}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              <FlagIcon className="w-4 h-4 mr-1" />
                              Complete
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Team 1 */}
                      <div className="text-center">
                        <h3 className="font-semibold mb-2 text-lg">{match.team1.teamName}</h3>
                        <div className="space-y-2">
                          {match.team1.players.map((player, idx) => (
                            <div key={player._id} className="flex items-center gap-2">
                              <Avatar className="w-8 h-8">
                                <AvatarImage src={player.avatarUrl} alt={player.name} />
                                <AvatarFallback className="text-xs">
                                  {player.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="text-sm">
                                <p className="font-medium">{player.name}</p>
                                <p className="text-xs text-muted-foreground">{player.eloRating}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Score */}
                      <div className="text-center">
                        <div className="text-6xl font-bold mb-4">
                          {match.team1Score} - {match.team2Score}
                        </div>
                        <div className="text-sm text-muted-foreground mb-4">
                          Game {match.currentGame} of {match.totalGames}
                        </div>
                        {match.status === "in_progress" && (
                          <div className="space-y-2">
                            <div className="flex justify-center gap-4">
                              <Button
                                size="sm"
                                onClick={() => updateScore(match._id, "team1", -1)}
                                disabled={match.team1Score === 0}
                                variant="outline"
                              >
                                <ChevronDownIcon className="w-4 h-4" />
                              </Button>
                              <div className="font-bold text-lg w-12">{match.team1Score}</div>
                              <Button
                                size="sm"
                                onClick={() => updateScore(match._id, "team1", 1)}
                                variant="outline"
                              >
                                <ChevronUpIcon className="w-4 h-4" />
                              </Button>
                            </div>
                            <div className="text-center text-xs text-muted-foreground">VS</div>
                            <div className="flex justify-center gap-4">
                              <Button
                                size="sm"
                                onClick={() => updateScore(match._id, "team2", -1)}
                                disabled={match.team2Score === 0}
                                variant="outline"
                              >
                                <ChevronDownIcon className="w-4 h-4" />
                              </Button>
                              <div className="font-bold text-lg w-12">{match.team2Score}</div>
                              <Button
                                size="sm"
                                onClick={() => updateScore(match._id, "team2", 1)}
                                variant="outline"
                              >
                                <ChevronUpIcon className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Team 2 */}
                      <div className="text-center">
                        <h3 className="font-semibold mb-2 text-lg">{match.team2.teamName}</h3>
                        <div className="space-y-2">
                          {match.team2.players.map((player, idx) => (
                            <div key={player._id} className="flex items-center gap-2">
                              <Avatar className="w-8 h-8">
                                <AvatarImage src={player.avatarUrl} alt={player.name} />
                                <AvatarFallback className="text-xs">
                                  {player.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="text-sm">
                                <p className="font-medium">{player.name}</p>
                                <p className="text-xs text-muted-foreground">{player.eloRating}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="teams" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map((team, index) => (
              <Card key={team._id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                      index === 0 ? "bg-yellow-500" : index === 1 ? "bg-gray-400" : "bg-gray-600"
                    }`}>
                      {index + 1}
                    </div>
                    {team.teamName}
                  </CardTitle>
                  <div className="text-right">
                    <div className="text-lg font-bold">{Math.round(team.averageRating)}</div>
                    <div className="text-xs text-muted-foreground">Avg ELO</div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {team.players.map((player) => (
                      <div key={player._id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={player.avatarUrl} alt={player.name} />
                            <AvatarFallback className="text-xs">
                              {player.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium">{player.name}</span>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {player.eloRating}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="leaderboard" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrophyIcon className="w-5 h-5" />
                Live Leaderboard
              </CardTitle>
              <CardDescription>
                Real-time rankings based on match results and ELO changes.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {/* Mock leaderboard */}
                {[
                  { name: "Alex Chen", wins: 3, losses: 0, eloChange: +45, currentElo: 1695 },
                  { name: "Sarah Johnson", wins: 2, losses: 1, eloChange: +12, currentElo: 1592 },
                  { name: "Mike Zhang", wins: 1, losses: 2, eloChange: -18, currentElo: 1402 },
                  { name: "Emma Wilson", wins: 1, losses: 2, eloChange: -22, currentElo: 1358 },
                ].map((player, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${
                        index === 0 ? "bg-yellow-500" : index === 1 ? "bg-gray-400" : index === 2 ? "bg-orange-600" : "bg-gray-600"
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">{player.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {player.wins}W/{player.losses}L
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{player.currentElo}</div>
                      <div className={`text-sm ${
                        player.eloChange > 0 ? "text-green-600" : player.eloChange < 0 ? "text-red-600" : "text-gray-600"
                      }`}>
                        {player.eloChange > 0 ? "+" : ""}{player.eloChange}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}