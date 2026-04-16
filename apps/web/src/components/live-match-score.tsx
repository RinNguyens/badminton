"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  TennisBallIcon,
  UsersIcon,
  ClockIcon,
  TrophyIcon,
  PlayIcon,
  PauseIcon,
  RotateCcwIcon,
  CheckCircleIcon,
  CourtIcon
} from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

interface LiveMatchScoreProps {
  matchId: Id<"matches">;
  isInLiveMode?: boolean;
}

export function LiveMatchScore({ matchId, isInLiveMode = false }: LiveMatchScoreProps) {
  const [liveScore, setLiveScore] = useState({ team1: 0, team2: 0 });
  const [isLive, setIsLive] = useState(false);
  const [matchStartTime, setMatchStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Get match data
  const match = useQuery(api.matches.getMatchesForSession,
    matchId ? { sessionId: matchId as any } : "skip"
  )?.find(m => m._id === matchId);

  const updateMatchScore = useMutation(api.matches.updateMatchScore);

  // Timer effect for live scoring
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isLive && matchStartTime) {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - matchStartTime) / 1000));
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isLive, matchStartTime]);

  // Sync with server data
  useEffect(() => {
    if (match) {
      setLiveScore({
        team1: match.team1Score || 0,
        team2: match.team2Score || 0,
      });
      setIsLive(match.matchStatus === "in_progress");
    }
  }, [match]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const incrementScore = (team: "team1" | "team2") => {
    const newScore = { ...liveScore };
    newScore[team]++;
    setLiveScore(newScore);
  };

  const decrementScore = (team: "team1" | "team2") => {
    const newScore = { ...liveScore };
    if (newScore[team] > 0) {
      newScore[team]--;
      setLiveScore(newScore);
    }
  };

  const startMatch = async () => {
    setIsLive(true);
    setMatchStartTime(Date.now());

    // Update match status to in_progress
    try {
      await updateMatchScore({
        matchId,
        team1Score: 0,
        team2Score: 0,
      });
    } catch (error: any) {
      console.error("Start match error:", error);
    }
  };

  const pauseMatch = () => {
    setIsLive(false);
  };

  const resumeMatch = () => {
    setIsLive(true);
  };

  const finishMatch = async () => {
    setIsLive(false);

    try {
      await updateMatchScore({
        matchId,
        team1Score: liveScore.team1,
        team2Score: liveScore.team2,
      });
    } catch (error: any) {
      console.error("Finish match error:", error);
    }
  };

  const resetScore = () => {
    setLiveScore({ team1: 0, team2: 0 });
    setElapsedTime(0);
    setMatchStartTime(null);
  };

  if (!match) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <TennisBallIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>Loading match...</p>
        </CardContent>
      </Card>
    );
  }

  const winner = liveScore.team1 > liveScore.team2 ? match.team1 :
                 liveScore.team2 > liveScore.team1 ? match.team2 : null;

  return (
    <Card className={`relative overflow-hidden ${isLive ? 'border-blue-500 border-2' : ''}`}>
      {isLive && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500">
          <div className="h-full bg-blue-600 animate-pulse"></div>
        </div>
      )}

      <CardHeader className="text-center">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TennisBallIcon className="w-5 h-5" />
            Live Match
          </CardTitle>
          <div className="flex items-center gap-2">
            {isLive && (
              <div className="flex items-center gap-1 text-red-600">
                <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">LIVE</span>
              </div>
            )}
            <Badge variant={match.matchStatus === "completed" ? "default" : "secondary"}>
              Match {match.matchOrder}
            </Badge>
          </div>
        </div>

        {match.courtNumber && (
          <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
            <CourtIcon className="w-4 h-4" />
            Court {match.courtNumber}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Timer */}
        {isLive && (
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 text-2xl font-mono font-bold">
              <ClockIcon className="w-6 h-6 text-gray-500" />
              {formatTime(elapsedTime)}
            </div>
          </div>
        )}

        {/* Score Display */}
        <div className="text-center">
          <div className="text-6xl font-bold font-mono mb-4">
            {liveScore.team1} - {liveScore.team2}
          </div>

          {/* Teams */}
          <div className="flex items-center justify-around">
            {/* Team 1 */}
            <div className={`text-center ${winner?._id === match.team1?._id ? 'text-green-600 font-bold' : ''}`}>
              <h3 className="font-medium mb-2">{match.team1?.teamName}</h3>
              <div className="flex items-center justify-center gap-1 mb-3">
                {match.team1?.players?.map((player: any) => (
                  <Avatar key={player._id} className="w-8 h-8">
                    <AvatarImage src={player.avatarUrl} />
                    <AvatarFallback>{player.name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                ))}
              </div>
            </div>

            <div className="text-gray-400 text-xl">VS</div>

            {/* Team 2 */}
            <div className={`text-center ${winner?._id === match.team2?._id ? 'text-green-600 font-bold' : ''}`}>
              <h3 className="font-medium mb-2">{match.team2?.teamName}</h3>
              <div className="flex items-center justify-center gap-1 mb-3">
                {match.team2?.players?.map((player: any) => (
                  <Avatar key={player._id} className="w-8 h-8">
                    <AvatarImage src={player.avatarUrl} />
                    <AvatarFallback>{player.name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Score Controls */}
        {isInLiveMode && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Team 1 Controls */}
              <div className="text-center space-y-2">
                <h4 className="font-medium">{match.team1?.teamName}</h4>
                <div className="flex justify-center gap-2">
                  <Button
                    onClick={() => decrementScore("team1")}
                    variant="outline"
                    size="sm"
                    disabled={!isLive}
                  >
                    -
                  </Button>
                  <Button
                    onClick={() => incrementScore("team1")}
                    size="sm"
                    disabled={!isLive}
                  >
                    +1
                  </Button>
                </div>
              </div>

              {/* Team 2 Controls */}
              <div className="text-center space-y-2">
                <h4 className="font-medium">{match.team2?.teamName}</h4>
                <div className="flex justify-center gap-2">
                  <Button
                    onClick={() => decrementScore("team2")}
                    variant="outline"
                    size="sm"
                    disabled={!isLive}
                  >
                    -
                  </Button>
                  <Button
                    onClick={() => incrementScore("team2")}
                    size="sm"
                    disabled={!isLive}
                  >
                    +1
                  </Button>
                </div>
              </div>
            </div>

            {/* Match Controls */}
            <div className="flex justify-center gap-2 pt-4 border-t">
              {!isLive && match.matchStatus === "scheduled" && (
                <Button onClick={startMatch} className="flex-1">
                  <PlayIcon className="w-4 h-4 mr-2" />
                  Start Match
                </Button>
              )}

              {isLive && (
                <Button onClick={pauseMatch} variant="outline" className="flex-1">
                  <PauseIcon className="w-4 h-4 mr-2" />
                  Pause
                </Button>
              )}

              {!isLive && match.matchStatus === "in_progress" && (
                <Button onClick={resumeMatch} className="flex-1">
                  <PlayIcon className="w-4 h-4 mr-2" />
                  Resume
                </Button>
              )}

              {(isLive || match.matchStatus === "in_progress") && (
                <Button onClick={finishMatch} variant="default" className="flex-1">
                  <CheckCircleIcon className="w-4 h-4 mr-2" />
                  Finish Match
                </Button>
              )}

              <Button onClick={resetScore} variant="outline" size="sm">
                <RotateCcwIcon className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Match Summary */}
        {match.matchStatus === "completed" && (
          <div className="text-center space-y-2 pt-4 border-t">
            <div className="flex items-center justify-center gap-2 text-green-600">
              <TrophyIcon className="w-5 h-5" />
              <span className="font-bold text-lg">
                {winner?.teamName} Wins!
              </span>
            </div>
            <p className="text-gray-500">
              Final Score: {liveScore.team1} - {liveScore.team2}
            </p>
          </div>
        )}

        {/* Badminton Scoring Guide */}
        {isInLiveMode && (
          <div className="text-xs text-gray-500 text-center">
            Standard badminton: First to 21 points (must win by 2), best of 3 games
          </div>
        )}
      </CardContent>
    </Card>
  );
}