"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  TrophyIcon,
  PlayIcon,
  CheckCircleIcon,
  XCircleIcon,
  UsersIcon,
  CourtIcon,
  PlusIcon,
  EditIcon
} from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

interface MatchScheduleViewProps {
  sessionId: Id<"sessions">;
  sessionDetails?: any;
}

export function MatchScheduleView({ sessionId, sessionDetails }: MatchScheduleViewProps) {
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [showScoreDialog, setShowScoreDialog] = useState(false);
  const [team1Score, setTeam1Score] = useState("");
  const [team2Score, setTeam2Score] = useState("");

  // Data queries
  const matches = useQuery(api.matches.getMatchesForSession, sessionId ? { sessionId } : "skip");
  const teams = useQuery(api.teams.getTeamsForSession, sessionId ? { sessionId } : "skip");
  const matchStats = useQuery(api.matches.getMatchStats, sessionId ? { sessionId } : "skip");

  // Mutations
  const generateMatches = useMutation(api.matches.generateMatches);
  const updateMatchScore = useMutation(api.matches.updateMatchScore);

  const handleGenerateMatches = async () => {
    if (!teams || teams.length < 2) {
      alert("Need at least 2 teams to generate matches");
      return;
    }

    try {
      await generateMatches({ sessionId });
      alert("Matches generated successfully!");
    } catch (error: any) {
      console.error("Generate matches error:", error);
      alert(`Error: ${error.message}`);
    }
  };

  const handleUpdateScore = async () => {
    if (!selectedMatch || !team1Score || !team2Score) return;

    try {
      await updateMatchScore({
        matchId: selectedMatch._id,
        team1Score: parseInt(team1Score),
        team2Score: parseInt(team2Score),
      });

      setShowScoreDialog(false);
      setSelectedMatch(null);
      setTeam1Score("");
      setTeam2Score("");
      alert("Match score updated successfully!");
    } catch (error: any) {
      console.error("Update score error:", error);
      alert(`Error: ${error.message}`);
    }
  };

  const openScoreDialog = (match: any) => {
    setSelectedMatch(match);
    setTeam1Score(match.team1Score?.toString() || "");
    setTeam2Score(match.team2Score?.toString() || "");
    setShowScoreDialog(true);
  };

  const getMatchStatusColor = (status: string) => {
    switch (status) {
      case "scheduled": return "secondary";
      case "in_progress": return "default";
      case "completed": return "outline";
      case "cancelled": return "destructive";
      default: return "secondary";
    }
  };

  const determineWinner = (match: any) => {
    if (!match.team1Score || !match.team2Score) return null;
    if (match.team1Score > match.team2Score) return match.team1;
    if (match.team2Score > match.team1Score) return match.team2;
    return null; // Tie
  };

  const isMatchLive = (match: any) => {
    return match.matchStatus === "in_progress";
  };

  return (
    <div className="space-y-6">
      {/* Match Statistics */}
      {matchStats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrophyIcon className="w-5 h-5" />
              Match Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{matchStats.totalMatches}</div>
                <div className="text-sm text-gray-500">Total Matches</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{matchStats.completedMatches}</div>
                <div className="text-sm text-gray-500">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{matchStats.inProgressMatches}</div>
                <div className="text-sm text-gray-500">In Progress</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{matchStats.completionRate}%</div>
                <div className="text-sm text-gray-500">Completion</div>
              </div>
            </div>

            {matchStats.completionRate > 0 && (
              <div className="mt-4">
                <Label>Tournament Progress</Label>
                <Progress value={matchStats.completionRate} className="mt-2" />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Match Generation Controls */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Match Schedule
          </CardTitle>
          <div className="flex gap-2">
            {matches && matches.length > 0 && (
              <Button variant="outline" size="sm">
                <EditIcon className="w-4 h-4 mr-2" />
                Edit Schedule
              </Button>
            )}
            <Button onClick={handleGenerateMatches} disabled={!teams || teams.length < 2}>
              <PlusIcon className="w-4 h-4 mr-2" />
              Generate Matches
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {!matches || matches.length === 0 ? (
            <div className="text-center py-12">
              <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2">No Matches Scheduled</h3>
              <p className="text-gray-500 mb-4">
                {teams && teams.length < 2
                  ? "Generate teams first to create matches"
                  : "Click 'Generate Matches' to create a round-robin tournament"
                }
              </p>
              {teams && teams.length >= 2 && (
                <Button onClick={handleGenerateMatches}>
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Create Round-Robin Tournament
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Session Info */}
              {sessionDetails && (
                <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{sessionDetails.sessionDate}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ClockIcon className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{sessionDetails.sessionTime}</span>
                  </div>
                  {sessionDetails.location && (
                    <div className="flex items-center gap-2">
                      <MapPinIcon className="w-4 h-4 text-gray-500" />
                      <span className="text-sm">{sessionDetails.location}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Matches List */}
              <div className="grid gap-4">
                {matches
                  .sort((a, b) => a.matchOrder - b.matchOrder)
                  .map((match) => {
                    const winner = determineWinner(match);
                    const isLive = isMatchLive(match);

                    return (
                      <Card key={match._id} className={`${isLive ? 'border-blue-500 border-2' : ''}`}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            {/* Match Header */}
                            <div className="flex items-center gap-3">
                              <div className="text-center">
                                <div className="text-sm font-medium">Match {match.matchOrder}</div>
                                <Badge variant={getMatchStatusColor(match.matchStatus)}>
                                  {match.matchStatus.replace('_', ' ')}
                                </Badge>
                              </div>

                              {/* Teams */}
                              <div className="flex items-center gap-4">
                                {/* Team 1 */}
                                <div className={`text-right ${winner?._id === match.team1?._id ? 'font-bold text-green-600' : ''}`}>
                                  <div className="font-medium">{match.team1?.teamName}</div>
                                  <div className="flex items-center gap-1 justify-end">
                                    {match.team1?.players?.slice(0, 2).map((player: any) => (
                                      <Avatar key={player._id} className="w-6 h-6">
                                        <AvatarImage src={player.avatarUrl} />
                                        <AvatarFallback>{player.name?.charAt(0)}</AvatarFallback>
                                      </Avatar>
                                    ))}
                                  </div>
                                </div>

                                {/* Score */}
                                <div className="text-center px-4">
                                  <div className="text-2xl font-bold">
                                    {match.team1Score || 0} - {match.team2Score || 0}
                                  </div>
                                  {winner && (
                                    <div className="text-xs text-green-600">
                                      {winner.teamName} wins
                                    </div>
                                  )}
                                </div>

                                {/* Team 2 */}
                                <div className={`${winner?._id === match.team2?._id ? 'font-bold text-green-600' : ''}`}>
                                  <div className="font-medium">{match.team2?.teamName}</div>
                                  <div className="flex items-center gap-1">
                                    {match.team2?.players?.slice(0, 2).map((player: any) => (
                                      <Avatar key={player._id} className="w-6 h-6">
                                        <AvatarImage src={player.avatarUrl} />
                                        <AvatarFallback>{player.name?.charAt(0)}</AvatarFallback>
                                      </Avatar>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2">
                              {match.matchStatus === "scheduled" && (
                                <Button
                                  onClick={() => openScoreDialog(match)}
                                  size="sm"
                                  variant="outline"
                                >
                                  <PlayIcon className="w-4 h-4 mr-2" />
                                  Start Match
                                </Button>
                              )}
                              {(match.matchStatus === "in_progress" || match.matchStatus === "completed") && (
                                <Button
                                  onClick={() => openScoreDialog(match)}
                                  size="sm"
                                  variant="outline"
                                >
                                  <EditIcon className="w-4 h-4 mr-2" />
                                  Update Score
                                </Button>
                              )}
                              {match.matchStatus === "completed" && winner && (
                                <div className="flex items-center gap-1 text-green-600">
                                  <TrophyIcon className="w-4 h-4" />
                                  <span className="text-sm font-medium">{winner.teamName}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Court Assignment */}
                          {match.courtNumber && (
                            <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
                              <CourtIcon className="w-4 h-4" />
                              Court {match.courtNumber}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Score Update Dialog */}
      <Dialog open={showScoreDialog} onOpenChange={setShowScoreDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedMatch?.matchStatus === "scheduled" ? "Start Match" : "Update Score"}
            </DialogTitle>
          </DialogHeader>
          {selectedMatch && (
            <div className="space-y-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="font-medium mb-2">{selectedMatch.team1?.teamName} vs {selectedMatch.team2?.teamName}</div>
                <Badge variant="outline">Match {selectedMatch.matchOrder}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="team1Score">{selectedMatch.team1?.teamName} Score</Label>
                  <Input
                    id="team1Score"
                    type="number"
                    min="0"
                    value={team1Score}
                    onChange={(e) => setTeam1Score(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label htmlFor="team2Score">{selectedMatch.team2?.teamName} Score</Label>
                  <Input
                    id="team2Score"
                    type="number"
                    min="0"
                    value={team2Score}
                    onChange={(e) => setTeam2Score(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <Button onClick={handleUpdateScore} className="w-full">
                {selectedMatch.matchStatus === "scheduled" ? "Start Match & Set Score" : "Update Score"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}