"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  TargetIcon,
  TrophyIcon,
  UsersIcon,
  EditIcon,
  CheckIcon,
  XIcon,
  PlusIcon,
  SaveIcon,
  RefreshCwIcon,
  PlayIcon,
  FlagIcon,
  CrownIcon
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
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  team1Score?: number;
  team2Score?: number;
  winner?: "team1" | "team2";
  startTime?: Date;
  endTime?: Date;
  duration?: number; // in minutes
}

interface MatchScheduleProps {
  teams: Team[];
  sessionDetails: {
    sessionDate: string;
    sessionTime: string;
    location?: string;
  };
  sessionId: string;
  isCreator: boolean;
  onMatchesGenerated?: (matches: Match[]) => void;
}

export function MatchSchedule({
  teams,
  sessionDetails,
  sessionId,
  isCreator,
  onMatchesGenerated
}: MatchScheduleProps) {
  const [editingMatch, setEditingMatch] = useState<string | null>(null);
  const [tempScores, setTempScores] = useState<{team1: number, team2: number}>({team1: 0, team2: 0});
  const [tempWinner, setTempWinner] = useState<"team1" | "team2" | null>(null);

  // First, try to get session by name (for URL parameters like "session-1")
  const sessionByName = useQuery(api.sessions.getSessionByName, sessionId ? { sessionName: sessionId } : "skip");

  // Use the found session ID or fallback to checking if sessionId is valid Convex ID
  const actualSessionId = sessionByName?._id || sessionId;
  const isValidSessionId = actualSessionId && actualSessionId.startsWith('0x') && actualSessionId.length >= 20;

  // Convex queries and mutations
  const getMatchesQuery = useQuery(api.matches.getMatchesForSession, isValidSessionId ? { sessionId: actualSessionId as any } : "skip");
  const generateMatchesMutation = useMutation(api.matches.generateMatches);
  const updateMatchScoreMutation = useMutation(api.matches.updateMatchScore);

  // Transform database matches to component format
  const transformedMatches = (getMatchesQuery || []).map((dbMatch: any) => ({
    _id: dbMatch._id,
    team1: dbMatch.team1,
    team2: dbMatch.team2,
    courtNumber: dbMatch.courtNumber || 1,
    scheduledTime: new Date(dbMatch.startTime || Date.now()),
    status: dbMatch.matchStatus || "scheduled",
    team1Score: dbMatch.team1Score,
    team2Score: dbMatch.team2Score,
    winner: (dbMatch.winnerTeamId === dbMatch.team1._id ? "team1" as const :
            dbMatch.winnerTeamId === dbMatch.team2._id ? "team2" as const : undefined),
    duration: 30 // Default duration in minutes
  }));

  const matches = transformedMatches;
  const matchesGenerated = matches.length > 0;

  const generateMatchSchedule = async () => {
    try {
      // Check if sessionId is a valid Convex ID before calling mutation
      if (!isValidSessionId) {
        alert("Invalid session ID. Cannot generate matches for this session.");
        return;
      }

      // Use Convex mutation to generate matches
      await generateMatchesMutation({ sessionId: actualSessionId as any });

      // Matches will be automatically loaded via the query
      onMatchesGenerated?.(matches);
    } catch (error) {
      console.error("Error generating matches:", error);
      alert("Failed to generate matches. Please try again.");
    }
  };

  const startEditingScore = (matchId: string) => {
    const match = matches.find(m => m._id === matchId);
    if (match) {
      setTempScores({
        team1: match.team1Score || 0,
        team2: match.team2Score || 0
      });
      setTempWinner(match.winner || null);
      setEditingMatch(matchId);
    }
  };

  const cancelEditing = () => {
    setEditingMatch(null);
    setTempScores({team1: 0, team2: 0});
    setTempWinner(null);
  };

  const saveScore = async (matchId: string) => {
    try {
      // Use Convex mutation to update match score
      await updateMatchScoreMutation({
        matchId: matchId as any,
        team1Score: tempScores.team1,
        team2Score: tempScores.team2
      });

      console.log(`Saved score for match ${matchId}:`, {
        team1Score: tempScores.team1,
        team2Score: tempScores.team2,
        winner: tempWinner
      });

      cancelEditing();
    } catch (error) {
      console.error("Error saving match score:", error);
      alert("Failed to save match score. Please try again.");
    }
  };

  const getMatchStatusBadge = (status: Match["status"]) => {
    const variants = {
      scheduled: "outline" as const,
      in_progress: "default" as const,
      completed: "default" as const,
      cancelled: "outline" as const,
    };

    const colors = {
      scheduled: "text-blue-600 bg-blue-50 border-blue-200",
      in_progress: "text-green-600 bg-green-50 border-green-200",
      completed: "text-purple-600 bg-purple-50 border-purple-200",
      cancelled: "text-red-600 bg-red-50 border-red-200",
    };

    const labels = {
      scheduled: "Scheduled",
      in_progress: "In Progress",
      completed: "Completed",
      cancelled: "Cancelled",
    };

    return (
      <Badge variant={variants[status]} className={colors[status]}>
        {labels[status]}
      </Badge>
    );
  };

  const updateScore = (team: "team1" | "team2", increment: number) => {
    setTempScores(prev => ({
      ...prev,
      [team]: Math.max(0, prev[team] + increment)
    }));
  };

  const getWinnerIcon = (team: "team1" | "team2", isWinner: boolean) => {
    if (isWinner) {
      return <TrophyIcon className="w-4 h-4 text-yellow-500" />;
    }
    return <div className="w-4 h-4" />;
  };

  const isEditing = (matchId: string) => editingMatch === matchId;

  const completedMatches = matches.filter(m => m.status === "completed");
  const upcomingMatches = matches.filter(m => m.status === "scheduled");

  return (
    <div className="space-y-6">
      {/* Session Info */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium">Date:</span>
              <span className="text-sm">{new Date(sessionDetails.sessionDate).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <ClockIcon className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium">Start:</span>
              <span className="text-sm">{sessionDetails.sessionTime}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPinIcon className="w-4 h-4 text-orange-600" />
              <span className="text-sm font-medium">Location:</span>
              <span className="text-sm">{sessionDetails.location || "TBD"}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {!matchesGenerated ? (
        <Card>
          <CardContent className="text-center py-12">
            <TargetIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Match Schedule Yet</h3>
            <p className="text-muted-foreground mb-6">
              Generate a round-robin match schedule for all teams.
            </p>
            {isCreator && (
              <Button
                onClick={generateMatchSchedule}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <TargetIcon className="w-4 h-4 mr-2" />
                Generate Match Schedule
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Schedule Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <TargetIcon className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                <div className="text-2xl font-bold">{matches.length}</div>
                <div className="text-sm text-muted-foreground">Total Matches</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <UsersIcon className="w-8 h-8 mx-auto mb-2 text-green-600" />
                <div className="text-2xl font-bold">{teams.length * 2}</div>
                <div className="text-sm text-muted-foreground">Total Players</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <TrophyIcon className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                <div className="text-2xl font-bold">{completedMatches.length}</div>
                <div className="text-sm text-muted-foreground">Completed</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <ClockIcon className="w-8 h-8 mx-auto mb-2 text-orange-600" />
                <div className="text-2xl font-bold">{upcomingMatches.length}</div>
                <div className="text-sm text-muted-foreground">Upcoming</div>
              </CardContent>
            </Card>
          </div>

          {/* Match Actions */}
          {isCreator && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  // Match clearing will be handled by Convex queries automatically
                  // No need for manual state clearing
                }}
              >
                <RefreshCwIcon className="w-4 h-4 mr-2" />
                Regenerate Schedule
              </Button>
            </div>
          )}

          {/* Matches List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Match Schedule</h3>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {matches.length} matches
                </span>
              </div>
            </div>

            <div className="grid gap-4">
              {matches.map((match, index) => (
                <Card key={match._id} className={`${
                  isEditing(match._id) ? "border-blue-300 bg-blue-50" : ""
                }`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-muted-foreground">
                          Match {index + 1}
                        </span>
                        {getMatchStatusBadge(match.status)}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          Court {match.courtNumber}
                        </Badge>
                        <div className="text-sm text-muted-foreground">
                          {match.scheduledTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                        {isCreator && !isEditing(match._id) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startEditingScore(match._id)}
                            disabled={match.status === "in_progress"}
                          >
                            <EditIcon className="w-4 h-4 mr-1" />
                            {match.status === "completed" ? "Edit Score" : "Enter Score"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Team 1 */}
                      <div className="text-center">
                        <h4 className="font-semibold mb-3 flex items-center justify-center gap-2">
                          {match.team1.teamName}
                          {getWinnerIcon("team1", match.winner === "team1")}
                        </h4>
                        <div className="space-y-2 mb-4">
                          {match.team1.players.map((player: any) => (
                            <div key={player._id} className="flex items-center justify-center gap-2">
                              <Avatar className="w-6 h-6">
                                <AvatarImage src={player.avatarUrl} alt={player.name} />
                                <AvatarFallback className="text-xs">
                                  {player.name.split(' ').map((n: any) => n[0]).join('').toUpperCase()}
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
                        {!isEditing(match._id) ? (
                          <div className="space-y-4">
                            <div className="text-4xl font-bold">
                              {match.team1Score || 0} - {match.team2Score || 0}
                            </div>
                            {match.winner && (
                              <Badge variant="outline" className="text-sm">
                                {match.winner === "team1" ? match.team1.teamName : match.team2.teamName} Wins
                              </Badge>
                            )}
                            {match.duration && (
                              <div className="text-sm text-muted-foreground">
                                {match.duration} minutes
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="text-2xl font-bold mb-2">
                              <span className={`${tempWinner === "team1" ? "text-green-600" : ""}`}>
                                {tempScores.team1}
                              </span>
                              <span className="mx-2">-</span>
                              <span className={`${tempWinner === "team2" ? "text-green-600" : ""}`}>
                                {tempScores.team2}
                              </span>
                            </div>

                            {/* Score Controls */}
                            <div className="space-y-3">
                              <div className="flex justify-center gap-2">
                                <div className="text-center">
                                  <p className="text-xs text-muted-foreground mb-1">Team 1</p>
                                  <div className="flex justify-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateScore("team1", -1)}
                                      disabled={tempScores.team1 === 0}
                                    >
                                      <XIcon className="w-3 h-3" />
                                    </Button>
                                    <span className="font-bold w-8">{tempScores.team1}</span>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateScore("team1", 1)}
                                    >
                                      <PlusIcon className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </div>
                                <div className="text-center">
                                  <p className="text-xs text-muted-foreground mb-1">Team 2</p>
                                  <div className="flex justify-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateScore("team2", -1)}
                                      disabled={tempScores.team2 === 0}
                                    >
                                      <XIcon className="w-3 h-3" />
                                    </Button>
                                    <span className="font-bold w-8">{tempScores.team2}</span>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateScore("team2", 1)}
                                    >
                                      <PlusIcon className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Team 2 */}
                      <div className="text-center">
                        <h4 className="font-semibold mb-3 flex items-center justify-center gap-2">
                          {match.team2.teamName}
                          {getWinnerIcon("team2", match.winner === "team2")}
                        </h4>
                        <div className="space-y-2 mb-4">
                          {match.team2.players.map((player: any) => (
                            <div key={player._id} className="flex items-center justify-center gap-2">
                              <Avatar className="w-6 h-6">
                                <AvatarImage src={player.avatarUrl} alt={player.name} />
                                <AvatarFallback className="text-xs">
                                  {player.name.split(' ').map((n: any) => n[0]).join('').toUpperCase()}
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

                    {/* Edit Controls */}
                    {isEditing(match._id) && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="flex items-center justify-between">
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Select Winner:</p>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant={tempWinner === "team1" ? "default" : "outline"}
                                onClick={() => setTempWinner("team1")}
                              >
                                {match.team1.teamName}
                              </Button>
                              <Button
                                size="sm"
                                variant={tempWinner === "team2" ? "default" : "outline"}
                                onClick={() => setTempWinner("team2")}
                              >
                                {match.team2.teamName}
                              </Button>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={cancelEditing}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => saveScore(match._id)}
                              disabled={!tempWinner}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <SaveIcon className="w-4 h-4 mr-1" />
                              Save Score
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}