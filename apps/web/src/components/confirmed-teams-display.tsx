"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  TrophyIcon,
  UsersIcon,
  TargetIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  PlayIcon,
  RefreshCwIcon,
  CrownIcon,
  CalendarIcon,
  CheckIcon,
  CalendarDaysIcon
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

interface ConfirmedTeamsDisplayProps {
  teams: Team[];
  sessionType: "singles" | "doubles" | "mixed";
  sessionId: string;
  groupId: string;
  isCreator: boolean;
  sessionDetails: {
    sessionDate: string;
    sessionTime: string;
    location?: string;
  };
}

export function ConfirmedTeamsDisplay({
  teams,
  sessionType,
  sessionId,
  groupId,
  isCreator,
  sessionDetails
}: ConfirmedTeamsDisplayProps) {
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

  const getTeamBadgeColor = (index: number) => {
    const colors = [
      "bg-blue-600",
      "bg-green-600",
      "bg-purple-600",
      "bg-orange-600",
      "bg-pink-600",
      "bg-yellow-600",
    ];
    return colors[index % colors.length];
  };

  const handleGoToMatches = () => {
    // Navigate to Matches tab where match schedule will be generated
    const url = `/groups/${groupId}/sessions/${sessionId}#matches`;
    window.location.href = url;

    // Fallback: also trigger a custom event for tab switching
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('switchToMatchesTab'));
    }, 100);
  };

  const generateMatchSchedule = () => {
    // Simple round-robin schedule for doubles/singles
    const matches: Array<{
      team1: Team;
      team2: Team;
      courtNumber: number;
      scheduledTime: Date;
    }> = [];
    const matchDuration = 30; // 30 minutes per match
    const sessionStartTime = new Date(`${sessionDetails.sessionDate} ${sessionDetails.sessionTime}`);

    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        const matchTime: Date = new Date(sessionStartTime.getTime() + matches.length * matchDuration * 60000);
        matches.push({
          team1: teams[i],
          team2: teams[j],
          courtNumber: ((matches.length % 3) + 1), // Rotate between 3 courts
          scheduledTime: matchTime,
        });
      }
    }
    return matches;
  };

  const matches = generateMatchSchedule();

  return (
    <div className="space-y-6">
      {/* Success Header */}
      <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
        <CardContent className="p-6 text-center">
          <CheckCircleIcon className="w-16 h-16 mx-auto text-green-600 mb-4" />
          <h2 className="text-2xl font-bold text-green-800 mb-2">Teams Confirmed!</h2>
          <p className="text-green-700">
            Session is ready for matches. Teams have been balanced and assigned.
          </p>
        </CardContent>
      </Card>

      {/* Teams Display */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <TargetIcon className="w-5 h-5" />
          Final Teams ({teams.length} teams)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teams.map((team, index) => (
            <Card key={team._id} className={`${getTeamColor(index)} border-2`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${getTeamBadgeColor(index)}`}>
                      {index + 1}
                    </div>
                    {team.teamName}
                  </CardTitle>
                  <div className="text-right">
                    <div className="text-lg font-bold">{Math.round(team.averageRating)}</div>
                    <div className="text-xs text-muted-foreground">Avg ELO</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {team.players.map((player, playerIndex) => (
                  <div
                    key={player._id}
                    className="flex items-center justify-between p-3 bg-white/70 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={player.avatarUrl} alt={player.name} />
                        <AvatarFallback className="text-sm font-medium">
                          {player.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{player.name}</p>
                        <p className="text-sm text-muted-foreground">{player.ranking}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className="text-sm">
                        {player.eloRating}
                      </Badge>
                      {playerIndex === 0 && (
                        <Badge variant="secondary" className="text-xs ml-1">
                          <CrownIcon className="w-3 h-3" />
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Match Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Match Schedule
          </CardTitle>
          <CardDescription>
            Automatic schedule for balanced court usage and timely matches
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Session Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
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

            {/* Match List */}
            <div className="space-y-3">
              {matches.slice(0, 6).map((match, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className="text-xs">
                      Match {index + 1}
                    </Badge>
                    <div className="flex items-center gap-3">
                      <div className="text-sm font-medium">{match.team1.teamName}</div>
                      <span className="text-muted-foreground">vs</span>
                      <div className="text-sm font-medium">{match.team2.teamName}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <MapPinIcon className="w-3 h-3" />
                      Court {match.courtNumber}
                    </div>
                    <div className="flex items-center gap-1">
                      <ClockIcon className="w-3 h-3" />
                      {match.scheduledTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </div>
                  </div>
                </div>
              ))}

              {matches.length > 6 && (
                <div className="text-center text-sm text-muted-foreground">
                  ...and {matches.length - 6} more matches
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-4 p-6 bg-muted/50 rounded-lg">
        {isCreator && (
          <Button
            onClick={handleGoToMatches}
            className="flex-1 bg-green-600 hover:bg-green-700"
          >
            <CalendarDaysIcon className="w-4 h-4 mr-2" />
            Go to Matches
          </Button>
        )}

        <Button
          variant="outline"
          className="flex-1"
          onClick={() => window.location.href = `/sessions/${sessionId}/scoreboard`}
        >
          <TrophyIcon className="w-4 h-4 mr-2" />
          View Scoreboard
        </Button>
      </div>

      {/* What's Next Info */}
      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <CheckCircleIcon className="w-5 h-5 text-green-600" />
            What's Next?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="font-medium text-green-700">For Session Creator:</h4>
              <ul className="text-sm space-y-2">
                <li className="flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 text-green-600" />
                  Generate match schedule for all courts
                </li>
                <li className="flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 text-green-600" />
                  Go to Matches tab to generate schedule
                </li>
                <li className="flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 text-green-600" />
                  Manage match scores and results
                </li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium text-blue-700">For Players:</h4>
              <ul className="text-sm space-y-2">
                <li className="flex items-center gap-2">
                  <UsersIcon className="w-4 h-4 text-blue-600" />
                  Check your team assignment and schedule
                </li>
                <li className="flex items-center gap-2">
                  <ClockIcon className="w-4 h-4 text-blue-600" />
                  Be ready at your scheduled match time
                </li>
                <li className="flex items-center gap-2">
                  <TrophyIcon className="w-4 h-4 text-blue-600" />
                  View match schedule and results
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}