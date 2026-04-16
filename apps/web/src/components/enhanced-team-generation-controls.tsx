"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  UsersIcon,
  TrophyIcon,
  ShuffleIcon,
  BalanceIcon,
  ZapIcon,
  CheckCircleIcon,
  ClockIcon,
  AlertTriangleIcon
} from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

interface EnhancedTeamGenerationControlsProps {
  sessionId: Id<"sessions">;
  onTeamsGenerated?: () => void;
}

export function EnhancedTeamGenerationControls({ sessionId, onTeamsGenerated }: EnhancedTeamGenerationControlsProps) {
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<"balanced" | "random" | "skill_based">("balanced");
  const [isGenerating, setIsGenerating] = useState(false);

  // Session and participants data
  const sessionDetails = useQuery(api.sessions.getSessionDetails, { sessionId });
  const teams = useQuery(api.teams.getTeamsForSession, sessionId ? { sessionId } : "skip");
  const teamBalance = useQuery(api.teams.getTeamBalanceAnalysis, sessionId ? { sessionId } : "skip");

  // Mutations
  const generateTeams = useMutation(api.teams.generateTeams);
  const deleteTeams = useMutation(api.teams.deleteTeams);

  const handleGenerateTeams = async () => {
    setIsGenerating(true);
    try {
      await generateTeams({ sessionId, algorithm: selectedAlgorithm });
      onTeamsGenerated?.();
    } catch (error: any) {
      console.error("Team generation error:", error);
      alert(`Error generating teams: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteTeams = async () => {
    if (!confirm("Are you sure you want to delete all teams?")) return;

    try {
      await deleteTeams({ sessionId });
    } catch (error: any) {
      console.error("Delete teams error:", error);
      alert(`Error deleting teams: ${error.message}`);
    }
  };

  // Calculate participant status breakdown
  const participantStats = sessionDetails?.participants?.reduce((acc, participant) => {
    acc[participant.status] = (acc[participant.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  const confirmedParticipants = participantStats?.playing || 0;
  const totalParticipants = sessionDetails?.participants?.length || 0;
  const minPlayers = sessionDetails?.minPlayers || 4;
  const maxPlayers = sessionDetails?.maxPlayers || 8;

  const canGenerateTeams = confirmedParticipants >= minPlayers && sessionDetails?.status === "ready";

  return (
    <div className="space-y-6">
      {/* Session Status & Participants */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UsersIcon className="w-5 h-5" />
            Session Participation Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Overall Status */}
            <div className="space-y-2">
              <h3 className="font-medium">Session Status</h3>
              <Badge variant={sessionDetails?.status === "ready" ? "default" : "secondary"} className="text-sm">
                {sessionDetails?.status}
              </Badge>
              <p className="text-sm text-gray-500">
                {sessionDetails?.name}
              </p>
            </div>

            {/* Participant Counts */}
            <div className="space-y-2">
              <h3 className="font-medium">Participants</h3>
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>Confirmed Playing:</span>
                  <span className="font-medium text-green-600">{confirmedParticipants}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Total Voted:</span>
                  <span>{totalParticipants}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Required:</span>
                  <span>{minPlayers}-{maxPlayers}</span>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div className="space-y-2">
              <h3 className="font-medium">Readiness</h3>
              <Progress
                value={(confirmedParticipants / maxPlayers) * 100}
                className="h-2"
              />
              <p className="text-sm text-gray-500">
                {confirmedParticipants}/{maxPlayers} confirmed
              </p>
            </div>

            {/* Generation Status */}
            <div className="space-y-2">
              <h3 className="font-medium">Team Generation</h3>
              {teams && teams.length > 0 ? (
                <div className="space-y-1">
                  <Badge variant="default">
                    {teams.length} teams generated
                  </Badge>
                  <Button
                    onClick={handleDeleteTeams}
                    variant="destructive"
                    size="sm"
                    className="w-full"
                  >
                    Delete Teams
                  </Button>
                </div>
              ) : (
                <div className="space-y-1">
                  <Badge variant="outline">No teams</Badge>
                  <Button
                    onClick={handleGenerateTeams}
                    disabled={!canGenerateTeams || isGenerating}
                    className="w-full"
                  >
                    {isGenerating ? "Generating..." : "Generate Teams"}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Participants List */}
          {sessionDetails?.participants && (
            <div className="mt-4 pt-4 border-t">
              <h3 className="font-medium mb-2">Participant Status</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {sessionDetails.participants.map((participant) => (
                  <div
                    key={participant._id}
                    className="flex items-center justify-between p-2 rounded-lg bg-gray-50"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={participant.avatarUrl} />
                        <AvatarFallback>{participant.name?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm">{participant.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        participant.status === "playing" ? "default" :
                        participant.status === "confirmed" ? "secondary" :
                        participant.status === "voted" ? "outline" :
                        "destructive"
                      }>
                        {participant.status}
                      </Badge>
                      {participant.status === "playing" && (
                        <CheckCircleIcon className="w-4 h-4 text-green-600" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Team Generation Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrophyIcon className="w-5 h-5" />
            Team Generation Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!canGenerateTeams && (
            <Alert className="mb-4">
              <AlertTriangleIcon className="w-4 h-4" />
              <AlertDescription>
                {confirmedParticipants < minPlayers
                  ? `Need at least ${minPlayers} confirmed participants (currently ${confirmedParticipants})`
                  : "Session must be in 'ready' status to generate teams"
                }
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Algorithm Selection */}
            <div className="space-y-4">
              <h3 className="font-medium">Generation Algorithm</h3>
              <Select value={selectedAlgorithm} onValueChange={(value: any) => setSelectedAlgorithm(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="balanced">
                    <div className="flex items-center gap-2">
                      <BalanceIcon className="w-4 h-4" />
                      Balanced (Snake Draft)
                    </div>
                  </SelectItem>
                  <SelectItem value="skill_based">
                    <div className="flex items-center gap-2">
                      <ZapIcon className="w-4 h-4" />
                      Skill-Based
                    </div>
                  </SelectItem>
                  <SelectItem value="random">
                    <div className="flex items-center gap-2">
                      <ShuffleIcon className="w-4 h-4" />
                      Random
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>

              <div className="text-sm text-gray-600 p-3 bg-gray-50 rounded-lg">
                {selectedAlgorithm === "balanced" && (
                  <p>Distributes players evenly using snake draft for fair teams based on ELO ratings.</p>
                )}
                {selectedAlgorithm === "skill_based" && (
                  <p>Groups players by skill levels and distributes evenly across teams.</p>
                )}
                {selectedAlgorithm === "random" && (
                  <p>Randomly assigns players to teams without considering skill levels.</p>
                )}
              </div>

              <Button
                onClick={handleGenerateTeams}
                disabled={!canGenerateTeams || isGenerating}
                className="w-full"
              >
                {isGenerating ? "Generating Teams..." : "Generate Teams"}
              </Button>
            </div>

            {/* Team Balance Analysis */}
            <div className="space-y-4">
              <h3 className="font-medium">Team Balance Analysis</h3>
              {teamBalance ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Teams:</span>
                      <div className="font-medium">{teamBalance.teamCount}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Avg Rating:</span>
                      <div className="font-medium">{teamBalance.averageRating}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Rating Diff:</span>
                      <div className="font-medium">{teamBalance.ratingDifference}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Balance Score:</span>
                      <div className="font-medium">{teamBalance.balanceScore}%</div>
                    </div>
                  </div>

                  {teamBalance.balanceScore >= 80 && (
                    <div className="text-green-600 text-sm flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4" />
                      Excellent team balance!
                    </div>
                  )}
                  {teamBalance.balanceScore >= 60 && teamBalance.balanceScore < 80 && (
                    <div className="text-yellow-600 text-sm flex items-center gap-2">
                      <ClockIcon className="w-4 h-4" />
                      Good team balance
                    </div>
                  )}
                  {teamBalance.balanceScore < 60 && (
                    <div className="text-red-600 text-sm flex items-center gap-2">
                      <AlertTriangleIcon className="w-4 h-4" />
                      Unbalanced teams - consider regenerating
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-gray-500 text-center py-4">
                  Generate teams to see balance analysis
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Generated Teams Display */}
      {teams && teams.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Generated Teams</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((team) => (
                <div key={team._id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium">{team.teamName}</h3>
                    <Badge variant="outline">
                      Rating: {Math.round(team.averageRating || 0)}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {team.players?.map((player) => (
                      <div key={player._id} className="flex items-center gap-2">
                        <Avatar className="w-6 h-6">
                          <AvatarImage src={player.avatarUrl} />
                          <AvatarFallback>{player.name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{player.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {player.ranking}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}