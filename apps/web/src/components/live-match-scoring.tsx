"use client";

import { useState, useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  TrophyIcon,
  PlayIcon,
  PauseIcon,
  RotateCcwIcon,
  FlagIcon,
  PlusIcon,
  MinusIcon,
  CrownIcon,
  UsersIcon,
  TimerIcon,
  TargetIcon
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
  players: Player[];
  averageRating: number;
}

interface LiveMatch {
  _id: string;
  team1: Team;
  team2: Team;
  courtNumber?: number;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  team1Score?: number;
  team2Score?: number;
  winner?: "team1" | "team2";
  startTime?: Date;
  endTime?: Date;
}

interface LiveMatchScoringProps {
  match: LiveMatch;
  isCreator: boolean;
  onMatchComplete?: (updatedMatch: LiveMatch) => void;
}

export function LiveMatchScoring({ match, isCreator, onMatchComplete }: LiveMatchScoringProps) {
  const [isLive, setIsLive] = useState(match.status === "in_progress");
  const [currentScore, setCurrentScore] = useState({
    team1: match.team1Score || 0,
    team2: match.team2Score || 0,
  });
  const [matchStartTime, setMatchStartTime] = useState<Date | null>(
    match.startTime ? new Date(match.startTime) : null
  );
  const [elapsedTime, setElapsedTime] = useState(0);

  // Mutations
  const updateMatchScoreMutation = useMutation(api.matches.updateMatchScore);
  const updateRatingsMutation = useMutation(api.rankings.updateMatchRatings);

  // Timer effect for live matches
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isLive && matchStartTime) {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - matchStartTime.getTime()) / 1000));
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isLive, matchStartTime]);

  // Format elapsed time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start match
  const startMatch = async () => {
    if (!isCreator) return;

    try {
      setIsLive(true);
      const now = new Date();
      setMatchStartTime(now);

      // Update match status to in_progress
      await updateMatchScoreMutation({
        matchId: match._id as any,
        team1Score: currentScore.team1,
        team2Score: currentScore.team2,
      });

      console.log("Match started:", match._id);
    } catch (error) {
      console.error("Error starting match:", error);
      setIsLive(false);
    }
  };

  // Update score
  const updateScore = async (team: "team1" | "team2", delta: number) => {
    if (!isCreator) return;

    const newScore = {
      ...currentScore,
      [team]: Math.max(0, currentScore[team] + delta)
    };

    setCurrentScore(newScore);

    try {
      await updateMatchScoreMutation({
        matchId: match._id as any,
        team1Score: newScore.team1,
        team2Score: newScore.team2,
      });
    } catch (error) {
      console.error("Error updating score:", error);
      // Revert on error
      setCurrentScore(currentScore);
    }
  };

  // Complete match and update ELO ratings
  const completeMatch = async (winner: "team1" | "team2") => {
    if (!isCreator) return;

    try {
      // First update the final score
      const finalScore = {
        ...currentScore,
        [winner === "team1" ? "team1" : "team2"]: (currentScore[winner === "team1" ? "team1" : "team2"] || 1)
      };

      await updateMatchScoreMutation({
        matchId: match._id as any,
        team1Score: finalScore.team1,
        team2Score: finalScore.team2,
      });

      // Get player IDs for ELO update
      const winnerPlayerIds = match[winner].players.map(p => p._id);
      const loserPlayerIds = match[winner === "team1" ? "team2" : "team1"].players.map(p => p._id);

      // Update ELO ratings
      await updateRatingsMutation({
        winnerTeamPlayerIds: winnerPlayerIds as any[],
        loserTeamPlayerIds: loserPlayerIds as any[],
      });

      setIsLive(false);

      const updatedMatch: LiveMatch = {
        ...match,
        team1Score: finalScore.team1,
        team2Score: finalScore.team2,
        winner,
        status: "completed",
        endTime: new Date(),
      };

      onMatchComplete?.(updatedMatch);
      console.log("Match completed and ratings updated:", updatedMatch);
    } catch (error) {
      console.error("Error completing match:", error);
    }
  };

  // Get winning team styling
  const getTeamStatus = (team: "team1" | "team2") => {
    if (!isLive && match.status === "completed") {
      return match.winner === team ? "winning" : match.winner ? "losing" : "draw";
    }
    return "playing";
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader className="text-center">
        <div className="flex items-center justify-between mb-4">
          <Badge variant={isLive ? "default" : "outline"} className="text-sm">
            {isLive ? (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                LIVE
              </div>
            ) : match.status === "completed" ? (
              "COMPLETED"
            ) : (
              "SCHEDULED"
            )}
          </Badge>

          {match.courtNumber && (
            <Badge variant="secondary">
              Court {match.courtNumber}
            </Badge>
          )}

          {isLive && matchStartTime && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <TimerIcon className="w-4 h-4" />
              {formatTime(elapsedTime)}
            </div>
          )}
        </div>

        <CardTitle className="text-2xl font-bold">
          {match.team1.teamName} vs {match.team2.teamName}
        </CardTitle>
        <CardDescription>
          {match.status === "completed" ? (
            <span className="flex items-center gap-2 justify-center">
              <TrophyIcon className="w-4 h-4 text-yellow-500" />
              Winner: {match.winner === "team1" ? match.team1.teamName : match.team2.teamName}
            </span>
          ) : isLive ? (
            "Match in progress"
          ) : (
            "Ready to start"
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Teams Display */}
        <div className="grid grid-cols-2 gap-6">
          {/* Team 1 */}
          <div className={`text-center p-4 rounded-lg border-2 ${
            getTeamStatus("team1") === "winning" ? "border-green-500 bg-green-50" :
            getTeamStatus("team1") === "losing" ? "border-gray-300 bg-gray-50" :
            "border-blue-200 bg-blue-50"
          }`}>
            <h3 className="font-semibold text-lg mb-3 flex items-center justify-center gap-2">
              {getTeamStatus("team1") === "winning" && <CrownIcon className="w-5 h-5 text-yellow-500" />}
              {getTeamStatus("team1") === "playing" && isLive && <PlayIcon className="w-5 h-5 text-blue-500" />}
              {match.team1.teamName}
            </h3>

            <div className="space-y-2 mb-4">
              {match.team1.players.map((player) => (
                <div key={player._id} className="flex items-center justify-center gap-2 text-sm">
                  <Avatar className="w-6 h-6">
                    <AvatarImage src={player.avatarUrl} alt={player.name} />
                    <AvatarFallback className="text-xs">
                      {player.name.split(' ').map((n: any) => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span>{player.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {player.eloRating}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="text-3xl font-bold mb-4">
              {currentScore.team1}
            </div>

            {/* Score Controls */}
            {isCreator && isLive && (
              <div className="flex justify-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateScore("team1", -1)}
                  disabled={currentScore.team1 === 0}
                >
                  <MinusIcon className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateScore("team1", 1)}
                >
                  <PlusIcon className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>

          {/* VS */}
          <div className="flex items-center justify-center">
            <div className="text-2xl font-bold text-muted-foreground">VS</div>
          </div>

          {/* Team 2 */}
          <div className={`text-center p-4 rounded-lg border-2 ${
            getTeamStatus("team2") === "winning" ? "border-green-500 bg-green-50" :
            getTeamStatus("team2") === "losing" ? "border-gray-300 bg-gray-50" :
            "border-red-200 bg-red-50"
          }`}>
            <h3 className="font-semibold text-lg mb-3 flex items-center justify-center gap-2">
              {getTeamStatus("team2") === "winning" && <CrownIcon className="w-5 h-5 text-yellow-500" />}
              {getTeamStatus("team2") === "playing" && isLive && <PlayIcon className="w-5 h-5 text-red-500" />}
              {match.team2.teamName}
            </h3>

            <div className="space-y-2 mb-4">
              {match.team2.players.map((player) => (
                <div key={player._id} className="flex items-center justify-center gap-2 text-sm">
                  <Avatar className="w-6 h-6">
                    <AvatarImage src={player.avatarUrl} alt={player.name} />
                    <AvatarFallback className="text-xs">
                      {player.name.split(' ').map((n: any) => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span>{player.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {player.eloRating}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="text-3xl font-bold mb-4">
              {currentScore.team2}
            </div>

            {/* Score Controls */}
            {isCreator && isLive && (
              <div className="flex justify-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateScore("team2", -1)}
                  disabled={currentScore.team2 === 0}
                >
                  <MinusIcon className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateScore("team2", 1)}
                >
                  <PlusIcon className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Match Controls */}
        {isCreator && (
          <div className="flex justify-center gap-4 pt-4 border-t">
            {!isLive && match.status !== "completed" && (
              <Button
                onClick={startMatch}
                className="bg-green-600 hover:bg-green-700"
              >
                <PlayIcon className="w-4 h-4 mr-2" />
                Start Match
              </Button>
            )}

            {isLive && (
              <>
                <Button
                  variant="outline"
                  onClick={() => completeMatch("team1")}
                  className="border-blue-500 text-blue-600 hover:bg-blue-50"
                >
                  <FlagIcon className="w-4 h-4 mr-2" />
                  {match.team1.teamName} Wins
                </Button>
                <Button
                  variant="outline"
                  onClick={() => completeMatch("team2")}
                  className="border-red-500 text-red-600 hover:bg-red-50"
                >
                  <FlagIcon className="w-4 h-4 mr-2" />
                  {match.team2.teamName} Wins
                </Button>
              </>
            )}
          </div>
        )}

        {/* Match Info */}
        {matchStartTime && (
          <div className="text-center text-sm text-muted-foreground pt-4 border-t">
            <div className="flex items-center justify-center gap-4">
              <span>Started: {matchStartTime.toLocaleTimeString()}</span>
              {match.endTime && <span>Ended: {match.endTime.toLocaleTimeString()}</span>}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}