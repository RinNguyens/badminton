"use client";

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  TrophyIcon,
  ClockIcon,
  CalendarIcon,
  TargetIcon,
  UsersIcon,
  CrownIcon,
  RotateCcwIcon,
  CheckIcon,
  XIcon
} from "lucide-react";

interface MatchHistoryProps {
  sessionId: string;
  teams: any[];
}

interface Match {
  _id: string;
  team1: {
    _id: string;
    teamName: string;
    players: Array<{
      _id: string;
      name: string;
      avatarUrl?: string;
      eloRating: number;
      ranking: string;
    }>;
  };
  team2: {
    _id: string;
    teamName: string;
    players: Array<{
      _id: string;
      name: string;
      avatarUrl?: string;
      eloRating: number;
      ranking: string;
    }>;
  };
  status: string;
  team1Score?: number;
  team2Score?: number;
  winnerTeamId?: string;
  startTime?: number;
  endTime?: number;
  courtNumber?: number;
}

export function MatchHistory({ sessionId, teams }: MatchHistoryProps) {
  // First, try to get session by name (for URL parameters like "session-1")
  const sessionByName = useQuery(api.sessions.getSessionByName, sessionId ? { sessionName: sessionId } : "skip");

  // Use the found session ID or fallback to checking if sessionId is valid Convex ID
  const actualSessionId = sessionByName?._id || sessionId;
  const isValidSessionId = actualSessionId && actualSessionId.startsWith('0x') && actualSessionId.length >= 20;

  // Get matches from database
  const matchesQuery = useQuery(api.matches.getMatchesForSession, isValidSessionId ? { sessionId: actualSessionId as any } : "skip");

  // Transform database matches to component format
  const matches: Match[] = (matchesQuery || []).map((dbMatch: any) => ({
    _id: dbMatch._id,
    team1: dbMatch.team1,
    team2: dbMatch.team2,
    status: dbMatch.matchStatus || "scheduled",
    team1Score: dbMatch.team1Score,
    team2Score: dbMatch.team2Score,
    winnerTeamId: dbMatch.winnerTeamId,
    startTime: dbMatch.startTime,
    endTime: dbMatch.endTime,
    courtNumber: dbMatch.courtNumber,
    matchOrder: dbMatch.matchOrder || 0,
  }));

  // Filter only completed matches and sort by completion time
  const completedMatches = matches
    .filter(match => match.status === "completed" && match.endTime)
    .sort((a, b) => (b.endTime || 0) - (a.endTime || 0));

  // Get match statistics
  const totalMatches = completedMatches.length;
  const totalDuration = completedMatches.reduce((sum, match) => {
    if (match.startTime && match.endTime) {
      return sum + (match.endTime - match.startTime);
    }
    return sum;
  }, 0);

  const averageMatchDuration = totalMatches > 0 ? Math.round(totalDuration / totalMatches / 60000) : 0;

  // Calculate team performance
  const teamStats = teams.map((team: any) => {
    const teamMatches = completedMatches.filter(match =>
      match.team1._id === team._id || match.team2._id === team._id
    );

    const wins = teamMatches.filter(match => match.winnerTeamId === team._id).length;
    const losses = teamMatches.length - wins;
    const winRate = teamMatches.length > 0 ? (wins / teamMatches.length) * 100 : 0;
    const pointsScored = teamMatches.reduce((sum, match) => {
      if (match.team1._id === team._id) {
        return sum + (match.team1Score || 0);
      } else {
        return sum + (match.team2Score || 0);
      }
    }, 0);
    const pointsConceded = teamMatches.reduce((sum, match) => {
      if (match.team1._id === team._id) {
        return sum + (match.team2Score || 0);
      } else {
        return sum + (match.team1Score || 0);
      }
    }, 0);

    return {
      ...team,
      matches: teamMatches.length,
      wins,
      losses,
      winRate: Math.round(winRate),
      pointsScored,
      pointsConceded,
      pointDifferential: pointsScored - pointsConceded,
    };
  }).sort((a, b) => b.wins - a.wins);

  if (completedMatches.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <TargetIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Completed Matches</h3>
          <p className="text-muted-foreground">
            Match history will appear here once matches are completed.
          </p>
        </CardContent>
      </Card>
    );
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatDuration = (startTime: number, endTime: number) => {
    const duration = Math.round((endTime - startTime) / 60000);
    return `${duration} min`;
  };

  return (
    <div className="space-y-6">
      {/* Match History Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="text-center p-4">
            <div className="text-2xl font-bold text-blue-600">{totalMatches}</div>
            <div className="text-sm text-muted-foreground">Total Matches</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="text-center p-4">
            <div className="text-2xl font-bold text-green-600">{averageMatchDuration}</div>
            <div className="text-sm text-muted-foreground">Avg Duration (min)</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="text-center p-4">
            <div className="text-2xl font-bold text-purple-600">
              {Math.round(completedMatches.reduce((sum, m) => sum + ((m.team1Score || 0) + (m.team2Score || 0)), 0) / totalMatches)}
            </div>
            <div className="text-sm text-muted-foreground">Avg Total Points</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="text-center p-4">
            <div className="text-2xl font-bold text-orange-600">
              {teamStats.length}
            </div>
            <div className="text-sm text-muted-foreground">Active Teams</div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Matches */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClockIcon className="w-6 h-6 text-blue-500" />
            Recent Matches
          </CardTitle>
          <CardDescription>
            Latest completed matches with scores and results
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {completedMatches.slice(0, 10).map((match) => {
              const isTeam1Winner = match.winnerTeamId === match.team1._id;
              const isTeam2Winner = match.winnerTeamId === match.team2._id;

              return (
                <div key={match._id} className="border rounded-lg p-4">
                  {/* Match Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">
                        Court {match.courtNumber || 1}
                      </Badge>
                      <div className="text-sm text-muted-foreground">
                        {match.startTime && formatDate(match.startTime)}
                      </div>
                      {match.endTime && match.startTime && (
                        <div className="text-sm text-muted-foreground">
                          Duration: {formatDuration(match.startTime, match.endTime)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <TrophyIcon className="w-4 h-4 text-yellow-500" />
                      <span className="text-sm font-medium">
                        {isTeam1Winner ? match.team1.teamName :
                         isTeam2Winner ? match.team2.teamName : "Draw"}
                      </span>
                    </div>
                  </div>

                  {/* Match Score */}
                  <div className="grid grid-cols-3 gap-4 items-center mb-4">
                    {/* Team 1 */}
                    <div className={`text-center p-3 rounded-lg ${
                      isTeam1Winner ? "bg-green-50 border border-green-200" : "bg-gray-50 border border-gray-200"
                    }`}>
                      <div className="flex items-center justify-center gap-2 mb-2">
                        {isTeam1Winner && <CrownIcon className="w-4 h-4 text-yellow-500" />}
                        <h3 className="font-semibold">{match.team1.teamName}</h3>
                      </div>
                      <div className="text-2xl font-bold">{match.team1Score || 0}</div>
                    </div>

                    {/* VS */}
                    <div className="text-center text-lg font-bold text-muted-foreground">
                      VS
                    </div>

                    {/* Team 2 */}
                    <div className={`text-center p-3 rounded-lg ${
                      isTeam2Winner ? "bg-green-50 border border-green-200" : "bg-gray-50 border border-gray-200"
                    }`}>
                      <div className="flex items-center justify-center gap-2 mb-2">
                        {isTeam2Winner && <CrownIcon className="w-4 h-4 text-yellow-500" />}
                        <h3 className="font-semibold">{match.team2.teamName}</h3>
                      </div>
                      <div className="text-2xl font-bold">{match.team2Score || 0}</div>
                    </div>
                  </div>

                  {/* Players */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="font-medium mb-2">Team 1 Players:</div>
                      <div className="space-y-1">
                        {match.team1.players.map((player) => (
                          <div key={player._id} className="flex items-center gap-2">
                            <Avatar className="w-5 h-5">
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
                    </div>

                    <div>
                      <div className="font-medium mb-2">Team 2 Players:</div>
                      <div className="space-y-1">
                        {match.team2.players.map((player) => (
                          <div key={player._id} className="flex items-center gap-2">
                            <Avatar className="w-5 h-5">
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
                    </div>
                  </div>
                </div>
              );
            })}

            {completedMatches.length > 10 && (
              <div className="text-center pt-4">
                <p className="text-sm text-muted-foreground">
                  Showing 10 of {completedMatches.length} completed matches
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Team Performance */}
      {teamStats.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UsersIcon className="w-6 h-6 text-purple-500" />
              Team Performance
            </CardTitle>
            <CardDescription>
              Team statistics based on completed matches
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {teamStats.map((team) => (
                <div key={team._id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div>
                      <h3 className="font-semibold">{team.teamName}</h3>
                      <div className="text-sm text-muted-foreground">
                        {team.matches} match{team.matches !== 1 ? 'es' : ''} played
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-4 mb-2">
                      <div className="text-center">
                        <div className="text-lg font-bold text-green-600">{team.wins}</div>
                        <div className="text-xs text-muted-foreground">Wins</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-red-600">{team.losses}</div>
                        <div className="text-xs text-muted-foreground">Losses</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-blue-600">{team.winRate}%</div>
                        <div className="text-xs text-muted-foreground">Win Rate</div>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Point Differential: {team.pointDifferential > 0 ? '+' : ''}{team.pointDifferential}
                    </div>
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