"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  SparklesIcon,
  TargetIcon,
  UsersIcon,
  TrophyIcon,
  RefreshCwIcon,
  CheckIcon,
  XIcon,
  CrownIcon,
  StarIcon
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

interface TeamGeneratorProps {
  sessionId: string;
  sessionType: "singles" | "doubles" | "mixed";
  participants: Player[];
  onTeamsGenerated?: (teams: Team[]) => void;
  isCreator: boolean;
}

export function TeamGenerator({
  sessionId,
  sessionType,
  participants,
  onTeamsGenerated,
  isCreator
}: TeamGeneratorProps) {
  const [open, setOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<"balanced" | "random" | "skill_based">("balanced");
  const [balanceAnalysis, setBalanceAnalysis] = useState<any>(null);

  // First, try to get session by name (for URL parameters like "session-1")
  const sessionByName = useQuery(api.sessions.getSessionByName, sessionId ? { sessionName: sessionId } : "skip");

  // Use the found session ID or fallback to checking if sessionId is valid Convex ID
  const actualSessionId = sessionByName?._id || sessionId;
  const isValidSessionId = actualSessionId && actualSessionId.startsWith('0x') && actualSessionId.length >= 20;

  // Convex mutations and queries
  const generateTeamsMutation = useMutation(api.teams.generateTeams);
  const getTeamsQuery = useQuery(api.teams.getTeamsForSession, isValidSessionId ? { sessionId: actualSessionId as any } : "skip");

  // Use teams from database query or fallback to empty array
  const teams = getTeamsQuery || [];

  const canGenerateTeams = participants.length >= (sessionType === "singles" ? 2 : 4);

  // Calculate balance analysis when teams are loaded
  useEffect(() => {
    if (teams.length > 0 && !balanceAnalysis) {
      // Transform database teams to component format for analysis
      const teamsForAnalysis = teams.map((team: any) => ({
        ...team,
        averageRating: team.teamRanking || 0, // Use teamRanking as averageRating
      }));
      const analysis = generateBalanceAnalysis(teamsForAnalysis);
      setBalanceAnalysis(analysis);
    }
  }, [teams, balanceAnalysis]);

  const handleGenerateTeams = async () => {
    setGenerating(true);
    try {
      // Debug logging
      console.log("Session Debug Info:");
      console.log("- Original sessionId:", sessionId);
      console.log("- sessionByName:", sessionByName);
      console.log("- actualSessionId:", actualSessionId);
      console.log("- isValidSessionId:", isValidSessionId);

      // Check if sessionId is a valid Convex ID before calling mutation
      if (!isValidSessionId) {
        alert(`Invalid session ID. Cannot generate teams for this session.\n\nDebug Info:\nOriginal: ${sessionId}\nFound by name: ${sessionByName?._id || 'null'}\nActual: ${actualSessionId}`);
        return;
      }

      // Use actual Convex mutation to generate teams
      await generateTeamsMutation({ sessionId: actualSessionId as any, algorithm: selectedAlgorithm });

      // Teams are now saved in database, the query will automatically update
      // The component will re-render with the new teams from getTeamsQuery

    } catch (error) {
      console.error("Error generating teams:", error);
      alert("Failed to generate teams. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleConfirmTeams = async () => {
    try {
      // Teams are already saved to database via generateTeams mutation
      // Just need to notify parent component and show confirmation
      console.log("Teams confirmed and saved to database:", teams);

      // Notify parent component to update session status and teams
      const teamsForParent = teams.map((team: any) => ({
        ...team,
        averageRating: team.teamRanking || 0, // Use teamRanking as averageRating
      }));
      onTeamsGenerated?.(teamsForParent);

      // Show success message (could use a toast notification)
      alert("Teams confirmed successfully! Session is now ready for matches.");

      // Close the dialog
      setOpen(false);

    } catch (error) {
      console.error("Error confirming teams:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert(`Failed to confirm teams: ${errorMessage}`);
    }
  };

  const generateMockTeams = (players: Player[], type: string, algorithm: string): Team[] => {
    const playersPerTeam = type === "singles" ? 1 : 2;
    const numberOfTeams = Math.floor(players.length / playersPerTeam);

    if (algorithm === "balanced") {
      // Sort by ELO and distribute using snake draft
      const sortedPlayers = [...players].sort((a, b) => b.eloRating - a.eloRating);
      const teams: Team[] = [];

      for (let i = 0; i < numberOfTeams; i++) {
        teams.push({
          _id: `team-${i}`,
          teamName: `Team ${String.fromCharCode(65 + i)}`,
          teamNumber: i + 1,
          players: [],
          averageRating: 0,
          createdAt: Date.now(),
        });
      }

      let playerIndex = 0;
      for (let round = 0; round < playersPerTeam; round++) {
        for (let teamIndex = 0; teamIndex < numberOfTeams; teamIndex++) {
          const actualTeamIndex = round % 2 === 0 ? teamIndex : numberOfTeams - 1 - teamIndex;
          if (playerIndex < sortedPlayers.length) {
            teams[actualTeamIndex].players.push(sortedPlayers[playerIndex]);
            playerIndex++;
          }
        }
      }

      // Calculate averages
      teams.forEach(team => {
        const totalRating = team.players.reduce((sum, player) => sum + player.eloRating, 0);
        team.averageRating = totalRating / team.players.length;
      });

      return teams;
    } else {
      // Random generation
      const shuffled = [...players].sort(() => Math.random() - 0.5);
      const teams: Team[] = [];

      for (let i = 0; i < numberOfTeams; i++) {
        const teamPlayers = shuffled.slice(i * playersPerTeam, (i + 1) * playersPerTeam);
        const totalRating = teamPlayers.reduce((sum, player) => sum + player.eloRating, 0);

        teams.push({
          _id: `team-${i}`,
          teamName: `Team ${String.fromCharCode(65 + i)}`,
          teamNumber: i + 1,
          players: teamPlayers,
          averageRating: totalRating / teamPlayers.length,
          createdAt: Date.now(),
        });
      }

      return teams;
    }
  };

  const generateBalanceAnalysis = (teams: Team[]) => {
    const ratings = teams.map(team => team.averageRating);
    const maxRating = Math.max(...ratings);
    const minRating = Math.min(...ratings);
    const avgRating = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;

    return {
      teamCount: teams.length,
      averageRating: Math.round(avgRating),
      ratingDifference: Math.round(maxRating - minRating),
      balanceScore: Math.round((1 - (maxRating - minRating) / avgRating) * 100),
    };
  };

  const getTeamColor = (index: number) => {
    const colors = [
      "bg-blue-50 border-blue-200",
      "bg-green-50 border-green-200",
      "bg-purple-50 border-purple-200",
      "bg-orange-50 border-orange-200",
      "bg-pink-50 border-pink-200",
      "bg-yellow-50 border-yellow-200",
    ];
    return colors[index % colors.length];
  };

  const getAlgorithmDescription = (algorithm: string) => {
    switch (algorithm) {
      case "balanced":
        return "Teams will be balanced using ELO ratings with snake draft";
      case "random":
        return "Teams will be generated randomly";
      case "skill_based":
        return "Teams will be grouped by skill levels";
      default:
        return "";
    }
  };

  if (!isCreator) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <SparklesIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">Waiting for Teams</h3>
          <p className="text-muted-foreground">
            The session creator will generate teams once enough players have joined.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          className="bg-green-600 hover:bg-green-700 w-full"
          disabled={!canGenerateTeams}
        >
          <SparklesIcon className="w-4 h-4 mr-2" />
          Generate Teams
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <SparklesIcon className="w-6 h-6 text-green-600" />
            Team Generation
          </DialogTitle>
          <DialogDescription>
            Create balanced teams for the {sessionType} session with {participants.length} players
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Algorithm Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Generation Algorithm</label>
            <Select
              value={selectedAlgorithm}
              onValueChange={(value: "balanced" | "random" | "skill_based") =>
                setSelectedAlgorithm(value)
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="balanced">
                  <div className="flex items-center gap-2">
                    <TargetIcon className="w-4 h-4" />
                    Balanced Teams (Recommended)
                  </div>
                </SelectItem>
                <SelectItem value="skill_based">
                  <div className="flex items-center gap-2">
                    <StarIcon className="w-4 h-4" />
                    Skill-Based Groups
                  </div>
                </SelectItem>
                <SelectItem value="random">
                  <div className="flex items-center gap-2">
                    <RefreshCwIcon className="w-4 h-4" />
                    Random Teams
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {getAlgorithmDescription(selectedAlgorithm)}
            </p>
          </div>

          {/* Generate Button */}
          {teams.length === 0 && (
            <div className="text-center">
              <Button
                onClick={handleGenerateTeams}
                disabled={generating || !canGenerateTeams}
                className="bg-green-600 hover:bg-green-700 h-12 px-8"
              >
                {generating ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Generating Teams...
                  </div>
                ) : (
                  <>
                    <SparklesIcon className="w-4 h-4 mr-2" />
                    Generate Teams ({participants.length} players)
                  </>
                )}
              </Button>
              {!canGenerateTeams && (
                <p className="text-sm text-muted-foreground mt-2">
                  Need at least {sessionType === "singles" ? 2 : 4} players to generate teams
                </p>
              )}
            </div>
          )}

          {/* Generated Teams */}
          {teams.length > 0 && (
            <>
              {/* Balance Analysis */}
              {balanceAnalysis && (
                <Card className="bg-gradient-to-r from-blue-50 to-green-50 border-blue-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <TargetIcon className="w-5 h-5 text-blue-600" />
                      Team Balance Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                      <div>
                        <div className="text-2xl font-bold text-blue-600">{balanceAnalysis.teamCount}</div>
                        <div className="text-sm text-muted-foreground">Teams</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">{balanceAnalysis.averageRating}</div>
                        <div className="text-sm text-muted-foreground">Avg ELO</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-orange-600">{balanceAnalysis.ratingDifference}</div>
                        <div className="text-sm text-muted-foreground">ELO Difference</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-purple-600">{balanceAnalysis.balanceScore}%</div>
                        <div className="text-sm text-muted-foreground">Balance Score</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Teams Display */}
              <div className="grid gap-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <TrophyIcon className="w-5 h-5" />
                  Generated Teams
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {teams.map((team, index) => (
                    <Card key={team._id} className={`${getTeamColor(index)} border-2`}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                              index === 0 ? "bg-yellow-500" :
                              index === 1 ? "bg-gray-400" :
                              index === 2 ? "bg-orange-600" : "bg-gray-600"
                            }`}>
                              {index + 1}
                            </div>
                            {team.teamName}
                          </CardTitle>
                          <div className="text-right">
                            <div className="text-lg font-bold">{Math.round((team as any).teamRanking || 0)}</div>
                            <div className="text-xs text-muted-foreground">Avg ELO</div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {team.players.map((player, playerIndex) => (
                          <div
                            key={player._id}
                            className="flex items-center justify-between p-2 bg-white/50 rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <Avatar className="w-8 h-8">
                                <AvatarImage src={player.avatarUrl} alt={player.name} />
                                <AvatarFallback className="text-xs">
                                  {player.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-sm">{player.name}</p>
                                <p className="text-xs text-muted-foreground">{player.ranking}</p>
                              </div>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {player.eloRating}
                            </Badge>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setBalanceAnalysis(null);
                  }}
                  className="flex-1"
                >
                  <RefreshCwIcon className="w-4 h-4 mr-2" />
                  Regenerate
                </Button>
                <Button
                  onClick={async () => {
                    // Save teams to backend
                    await handleConfirmTeams();
                    setOpen(false);
                  }}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <CheckIcon className="w-4 h-4 mr-2" />
                  Confirm Teams
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}