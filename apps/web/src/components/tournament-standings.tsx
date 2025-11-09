"use client";

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  TrophyIcon,
  CrownIcon,
  TargetIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  UsersIcon,
  StarIcon
} from "lucide-react";

interface TournamentStandingsProps {
  sessionId: string;
  teams: any[];
}

interface PlayerStats {
  _id: string;
  name: string;
  avatarUrl?: string;
  eloRating: number;
  ranking: string;
  totalMatches: number;
  wins: number;
  losses: number;
  winRate: number;
  pointsScored: number;
  pointsConceded: number;
  pointDifferential: number;
  tier?: string;
}

export function TournamentStandings({ sessionId, teams }: TournamentStandingsProps) {
  // First, try to get session by name (for URL parameters like "session-1")
  const sessionByName = useQuery(api.sessions.getSessionByName, sessionId ? { sessionName: sessionId } : "skip");

  // Use the found session ID or fallback to checking if sessionId is valid Convex ID
  const actualSessionId = sessionByName?._id || sessionId;
  const isValidSessionId = actualSessionId && actualSessionId.startsWith('0x') && actualSessionId.length >= 20;

  // Get player statistics from the rankings API
  const playerStatsQuery = useQuery(api.rankings.getUserRankings, { limit: 50 });

  // Transform database player stats to component format
  const playerStats: PlayerStats[] = (playerStatsQuery || []).map((dbPlayer: any) => ({
    _id: dbPlayer._id,
    name: dbPlayer.name,
    avatarUrl: dbPlayer.avatarUrl,
    eloRating: dbPlayer.eloRating || 0,
    ranking: dbPlayer.ranking,
    totalMatches: dbPlayer.totalMatches || 0,
    wins: dbPlayer.wins || 0,
    losses: dbPlayer.losses || 0,
    winRate: dbPlayer.winRate || 0,
    pointsScored: dbPlayer.pointsScored || 0,
    pointsConceded: dbPlayer.pointsConceded || 0,
    pointDifferential: dbPlayer.pointDifferential || 0,
    tier: dbPlayer.tier,
  }));

  // Calculate team statistics
  const teamStandings = teams.map((team: any) => {
    const teamPlayers = playerStats.filter(p =>
      team.players.some((tp: any) => tp._id === p._id)
    );

    const totalWins = teamPlayers.reduce((sum, p) => sum + (p.wins || 0), 0);
    const totalLosses = teamPlayers.reduce((sum, p) => sum + (p.losses || 0), 0);
    const totalMatches = totalWins + totalLosses;
    const winRate = totalMatches > 0 ? (totalWins / totalMatches) * 100 : 0;
    const avgElo = teamPlayers.reduce((sum, p) => sum + (p.eloRating || 0), 0) / (teamPlayers.length || 1);

    return {
      ...team,
      wins: totalWins,
      losses: totalLosses,
      matches: totalMatches,
      winRate: Math.round(winRate),
      avgElo: Math.round(avgElo),
      players: teamPlayers,
    };
  }).sort((a, b) => {
    // Sort by wins first, then by win rate, then by avg ELO
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.avgElo - a.avgElo;
  });

  // Get top individual players
  const topPlayers = playerStats.slice(0, 10);

  // Get position color and icon
  const getPositionDisplay = (position: number) => {
    if (position === 0) {
      return { color: "text-yellow-500", bg: "bg-yellow-100 border-yellow-300", icon: CrownIcon, label: "1st" };
    } else if (position === 1) {
      return { color: "text-gray-400", bg: "bg-gray-100 border-gray-300", icon: TrophyIcon, label: "2nd" };
    } else if (position === 2) {
      return { color: "text-orange-600", bg: "bg-orange-100 border-orange-300", icon: TrophyIcon, label: "3rd" };
    } else {
      return { color: "text-muted-foreground", bg: "bg-background border-border", icon: null, label: `${position + 1}th` };
    }
  };

  // Get tier color
  const getTierColor = (tier?: string) => {
    switch (tier) {
      case "Grandmaster": return "text-red-600 bg-red-50";
      case "Master": return "text-purple-600 bg-purple-50";
      case "Expert": return "text-blue-600 bg-blue-50";
      case "Advanced": return "text-green-600 bg-green-50";
      case "Intermediate": return "text-yellow-600 bg-yellow-50";
      case "Novice": return "text-gray-600 bg-gray-50";
      default: return "text-slate-600 bg-slate-50";
    }
  };

  if (teams.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <TrophyIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Teams Yet</h3>
          <p className="text-muted-foreground">
            Teams need to be generated before standings can be displayed.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Team Standings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrophyIcon className="w-6 h-6 text-yellow-500" />
            Tournament Standings
          </CardTitle>
          <CardDescription>
            Live rankings based on match results and ELO ratings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teamStandings.map((team, index) => {
              const position = getPositionDisplay(index);
              const PositionIcon = position.icon;

              return (
                <div
                  key={team._id}
                  className={`flex items-center justify-between p-4 rounded-lg border-2 ${position.bg}`}
                >
                  <div className="flex items-center gap-4">
                    {/* Position */}
                    <div className={`flex items-center justify-center w-12 h-12 rounded-full ${position.color}`}>
                      {PositionIcon ? (
                        <PositionIcon className="w-6 h-6" />
                      ) : (
                        <span className="text-lg font-bold">{index + 1}</span>
                      )}
                    </div>

                    {/* Team Info */}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{team.teamName}</h3>
                        <Badge variant="outline" className="text-xs">
                          Avg ELO: {team.avgElo}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <UsersIcon className="w-4 h-4" />
                        {team.players.length} player{team.players.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-right">
                    <div className="flex items-center gap-4 mb-2">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">{team.wins}</div>
                        <div className="text-xs text-muted-foreground">Wins</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-600">{team.losses}</div>
                        <div className="text-xs text-muted-foreground">Losses</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{team.winRate}%</div>
                        <div className="text-xs text-muted-foreground">Win Rate</div>
                      </div>
                    </div>
                    {team.matches > 0 && (
                      <div className="flex items-center gap-1 text-sm">
                        {team.winRate >= 70 ? (
                          <TrendingUpIcon className="w-4 h-4 text-green-500" />
                        ) : team.winRate >= 50 ? (
                          <TargetIcon className="w-4 h-4 text-blue-500" />
                        ) : (
                          <TrendingDownIcon className="w-4 h-4 text-red-500" />
                        )}
                        <span className="text-muted-foreground">
                          {team.matches} match{team.matches !== 1 ? 'es' : ''} played
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Top Players */}
      {topPlayers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StarIcon className="w-6 h-6 text-purple-500" />
              Top Players
            </CardTitle>
            <CardDescription>
              Individual player rankings based on ELO ratings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {topPlayers.map((player, index) => {
                const position = getPositionDisplay(index);
                const PositionIcon = position.icon;

                return (
                  <div
                    key={player._id}
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div className="flex items-center gap-3">
                      {/* Position */}
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full ${position.color}`}>
                        {PositionIcon ? (
                          <PositionIcon className="w-4 h-4" />
                        ) : (
                          <span className="text-sm font-bold">{index + 1}</span>
                        )}
                      </div>

                      {/* Player Info */}
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={player.avatarUrl} alt={player.name} />
                        <AvatarFallback className="text-xs">
                          {player.name.split(' ').map((n: any) => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{player.name}</div>
                        <div className="flex items-center gap-2 text-sm">
                          <Badge className={getTierColor(player.tier)}>
                            {player.tier || player.ranking}
                          </Badge>
                          <span className="text-muted-foreground">{player.ranking}</span>
                        </div>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="text-right">
                      <div className="font-bold text-lg">{player.eloRating}</div>
                      <div className="text-xs text-muted-foreground">
                        {player.totalMatches} matches • {player.winRate.toFixed(1)}% win rate
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}