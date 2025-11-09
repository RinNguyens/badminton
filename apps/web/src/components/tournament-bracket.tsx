"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrophyIcon,
  UsersIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  CircleIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from "lucide-react";

interface TournamentBracketProps {
  sessionId: string;
  teams: any[];
  onMatchSelect?: (match: any) => void;
}

interface Match {
  _id: string;
  team1?: {
    _id: string;
    teamName: string;
    players: any[];
  };
  team2?: {
    _id: string;
    teamName: string;
    players: any[];
  };
  status: string;
  team1Score?: number;
  team2Score?: number;
  winnerTeamId?: string;
  matchOrder: number;
  courtNumber?: number;
  startTime?: number;
  endTime?: number;
}

interface BracketRound {
  roundNumber: number;
  roundName: string;
  matches: Match[];
}

export function TournamentBracket({ sessionId, teams, onMatchSelect }: TournamentBracketProps) {
  const [expandedRound, setExpandedRound] = useState<number | null>(null);

  // First, try to get session by name (for URL parameters like "session-1")
  const sessionByName = useQuery(api.sessions.getSessionByName, sessionId ? { sessionName: sessionId } : "skip");

  // Use the found session ID or fallback to checking if sessionId is valid Convex ID
  const actualSessionId = sessionByName?._id || sessionId;
  const isValidSessionId = actualSessionId && actualSessionId.startsWith('0x') && actualSessionId.length >= 20;

  // Get all matches for this session
  const matchesQuery = useQuery(api.matches.getMatchesForSession, isValidSessionId ? { sessionId: actualSessionId as any } : "skip");

  // Transform database matches to component format
  const allMatches: Match[] = (matchesQuery || []).map((dbMatch: any) => ({
    _id: dbMatch._id,
    team1: dbMatch.team1,
    team2: dbMatch.team2,
    status: dbMatch.matchStatus || "scheduled",
    team1Score: dbMatch.team1Score,
    team2Score: dbMatch.team2Score,
    winnerTeamId: dbMatch.winnerTeamId,
    matchOrder: dbMatch.matchOrder || 0,
    courtNumber: dbMatch.courtNumber,
    startTime: dbMatch.startTime,
    endTime: dbMatch.endTime,
  }));

  // If no teams, no bracket
  if (teams.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <TrophyIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No Tournament Bracket</h3>
          <p className="text-muted-foreground">
            Teams need to be generated to create the tournament bracket.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Create bracket rounds based on number of teams
  const createBracketRounds = (): BracketRound[] => {
    const rounds: BracketRound[] = [];
    let numTeams = teams.length;
    let roundNumber = 1;

    while (numTeams > 1) {
      const numMatches = Math.ceil(numTeams / 2);
      const matchesInRound = allMatches.filter(match =>
        Math.floor((match.matchOrder - 1) / numMatches) === roundNumber - 1
      );

      let roundName = "";
      if (numTeams <= 2) {
        roundName = "Finals";
      } else if (numTeams <= 4) {
        roundName = "Semifinals";
      } else if (numTeams <= 8) {
        roundName = "Quarterfinals";
      } else {
        roundName = `Round of ${numTeams}`;
      }

      rounds.push({
        roundNumber,
        roundName,
        matches: matchesInRound.sort((a, b) => a.matchOrder - b.matchOrder)
      });

      numTeams = Math.ceil(numTeams / 2);
      roundNumber++;
    }

    return rounds;
  };

  const bracketRounds = createBracketRounds();

  // Generate placeholder matches if no matches exist yet
  const generatePlaceholderRounds = (): BracketRound[] => {
    const rounds: BracketRound[] = [];
    let numTeams = teams.length;
    let roundNumber = 1;
    let matchOrder = 1;

    while (numTeams > 1) {
      const numMatches = Math.ceil(numTeams / 2);
      const placeholderMatches: Match[] = [];

      for (let i = 0; i < numMatches; i++) {
        const team1Index = i * 2;
        const team2Index = i * 2 + 1;

        placeholderMatches.push({
          _id: `placeholder-${roundNumber}-${i}`,
          team1: team1Index < teams.length ? teams[team1Index] : undefined,
          team2: team2Index < teams.length ? teams[team2Index] : undefined,
          status: "scheduled",
          matchOrder: matchOrder++,
        });
      }

      let roundName = "";
      if (numTeams <= 2) {
        roundName = "Finals";
      } else if (numTeams <= 4) {
        roundName = "Semifinals";
      } else if (numTeams <= 8) {
        roundName = "Quarterfinals";
      } else {
        roundName = `Round of ${numTeams}`;
      }

      rounds.push({
        roundNumber,
        roundName,
        matches: placeholderMatches
      });

      numTeams = Math.ceil(numTeams / 2);
      roundNumber++;
    }

    return rounds;
  };

  const displayRounds = bracketRounds.length > 0 ? bracketRounds : generatePlaceholderRounds();

  // Get match status display
  const getMatchStatus = (match: Match) => {
    if (match.status === "completed") {
      return {
        icon: CheckCircleIcon,
        color: "text-green-600",
        bg: "bg-green-100 border-green-300",
        label: "Completed"
      };
    } else if (match.status === "in_progress") {
      return {
        icon: ClockIcon,
        color: "text-blue-600",
        bg: "bg-blue-100 border-blue-300",
        label: "In Progress"
      };
    } else {
      return {
        icon: CircleIcon,
        color: "text-gray-400",
        bg: "bg-gray-100 border-gray-300",
        label: "Scheduled"
      };
    }
  };

  // Get winner of a match
  const getMatchWinner = (match: Match) => {
    if (!match.winnerTeamId || !match.team1 || !match.team2) return null;
    return match.winnerTeamId === match.team1._id ? match.team1 : match.team2;
  };

  // Calculate tournament statistics
  const completedMatches = allMatches.filter(m => m.status === "completed").length;
  const totalMatches = allMatches.length;
  const tournamentProgress = totalMatches > 0 ? (completedMatches / totalMatches) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Tournament Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrophyIcon className="w-6 h-6 text-yellow-500" />
            Tournament Bracket
          </CardTitle>
          <CardDescription>
            Round-robin tournament bracket with {teams.length} teams
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{teams.length}</div>
              <div className="text-sm text-muted-foreground">Teams</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{completedMatches}</div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{totalMatches - completedMatches}</div>
              <div className="text-sm text-muted-foreground">Remaining</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{Math.round(tournamentProgress)}%</div>
              <div className="text-sm text-muted-foreground">Progress</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div
              className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${tournamentProgress}%` }}
            ></div>
          </div>
        </CardContent>
      </Card>

      {/* Bracket Rounds */}
      <div className="space-y-6">
        {displayRounds.map((round) => (
          <Card key={round.roundNumber}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold">{round.roundName}</h3>
                  <Badge variant="outline">
                    {round.matches.length} match{round.matches.length !== 1 ? 'es' : ''}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpandedRound(expandedRound === round.roundNumber ? null : round.roundNumber)}
                >
                  {expandedRound === round.roundNumber ? (
                    <ChevronUpIcon className="w-4 h-4" />
                  ) : (
                    <ChevronDownIcon className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </CardHeader>
            {expandedRound === round.roundNumber && (
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {round.matches.map((match) => {
                    const status = getMatchStatus(match);
                    const StatusIcon = status.icon;
                    const winner = getMatchWinner(match);

                    return (
                      <div
                        key={match._id}
                        className={`border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                          status.bg
                        } ${onMatchSelect ? 'hover:shadow-md' : ''}`}
                        onClick={() => onMatchSelect?.(match)}
                      >
                        {/* Match Header */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <StatusIcon className={`w-4 h-4 ${status.color}`} />
                            <Badge variant="outline" className="text-xs">
                              Match {match.matchOrder}
                            </Badge>
                            {match.courtNumber && (
                              <Badge variant="secondary" className="text-xs">
                                Court {match.courtNumber}
                              </Badge>
                            )}
                          </div>
                          <span className={`text-xs font-medium ${status.color}`}>
                            {status.label}
                          </span>
                        </div>

                        {/* Teams */}
                        {match.team1 && match.team2 ? (
                          <div className="space-y-3">
                            {/* Team 1 */}
                            <div className={`flex items-center justify-between p-2 rounded ${
                              winner?._id === match.team1._id ? 'bg-green-50 border border-green-300' : 'bg-white'
                            }`}>
                              <div className="flex items-center gap-2">
                                {winner?._id === match.team1._id && (
                                  <TrophyIcon className="w-4 h-4 text-yellow-500" />
                                )}
                                <div>
                                  <div className="font-medium text-sm">{match.team1.teamName}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {match.team1.players?.length || 0} players
                                  </div>
                                </div>
                              </div>
                              <div className="text-lg font-bold">
                                {match.team1Score || 0}
                              </div>
                            </div>

                            {/* VS */}
                            <div className="text-center text-sm text-muted-foreground">VS</div>

                            {/* Team 2 */}
                            <div className={`flex items-center justify-between p-2 rounded ${
                              winner?._id === match.team2._id ? 'bg-green-50 border border-green-300' : 'bg-white'
                            }`}>
                              <div className="flex items-center gap-2">
                                {winner?._id === match.team2._id && (
                                  <TrophyIcon className="w-4 h-4 text-yellow-500" />
                                )}
                                <div>
                                  <div className="font-medium text-sm">{match.team2.teamName}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {match.team2.players?.length || 0} players
                                  </div>
                                </div>
                              </div>
                              <div className="text-lg font-bold">
                                {match.team2Score || 0}
                              </div>
                            </div>
                          </div>
                        ) : (
                          // Placeholder match with TBD
                          <div className="space-y-3">
                            <div className="flex items-center justify-between p-2 rounded bg-gray-50">
                              <div className="text-sm text-muted-foreground">TBD</div>
                              <div className="text-lg font-bold">-</div>
                            </div>
                            <div className="text-center text-sm text-muted-foreground">VS</div>
                            <div className="flex items-center justify-between p-2 rounded bg-gray-50">
                              <div className="text-sm text-muted-foreground">TBD</div>
                              <div className="text-lg font-bold">-</div>
                            </div>
                          </div>
                        )}

                        {/* Match Time */}
                        {match.startTime && (
                          <div className="text-xs text-muted-foreground mt-2 pt-2 border-t">
                            {new Date(match.startTime).toLocaleString()}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {round.matches.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <UsersIcon className="w-12 h-12 mx-auto mb-2" />
                    <p>No matches scheduled for this round yet</p>
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* Tournament Legend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-4 h-4 text-green-600" />
              <span>Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <ClockIcon className="w-4 h-4 text-blue-600" />
              <span>In Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <CircleIcon className="w-4 h-4 text-gray-400" />
              <span>Scheduled</span>
            </div>
            <div className="flex items-center gap-2">
              <TrophyIcon className="w-4 h-4 text-yellow-500" />
              <span>Winner</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}