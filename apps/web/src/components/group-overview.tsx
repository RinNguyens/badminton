"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrophyIcon,
  TrendingUpIcon,
  UsersIcon,
  TargetIcon,
  StarIcon,
  MedalIcon,
  CrownIcon,
  AwardIcon
} from "lucide-react";

interface Player {
  _id: string;
  name: string;
  avatarUrl?: string;
  ranking: string;
  eloRating: number;
  tier: string;
  rank: number;
  totalMatches: number;
  wins: number;
  losses: number;
  winRate: number;
  pointsScored: number;
  pointsConceded: number;
  pointDifferential: number;
}

interface GroupOverviewProps {
  groupId: string;
  groupName?: string;
}

export function GroupOverview({ groupId, groupName }: GroupOverviewProps) {
  const [topRankings, setTopRankings] = useState<Player[]>([]);
  const [topElo, setTopElo] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroupOverview();
  }, [groupId]);

  const fetchGroupOverview = async () => {
    try {
      // This will be replaced with actual Convex queries
      // const [rankings, eloPlayers] = await Promise.all([
      //   getTopPlayers({ groupId, limit: 5 }),
      //   getTopPlayers({ groupId, limit: 5, sortBy: 'elo' })
      // ]);

      // Mock data for now
      const mockRankings: Player[] = [
        {
          _id: "1",
          name: "Alex Chen",
          ranking: "Fairly Good",
          eloRating: 1650,
          tier: "Expert",
          rank: 1,
          totalMatches: 45,
          wins: 38,
          losses: 7,
          winRate: 84.4,
          pointsScored: 892,
          pointsConceded: 456,
          pointDifferential: 436,
        },
        {
          _id: "2",
          name: "Sarah Johnson",
          ranking: "Fairly Good",
          eloRating: 1580,
          tier: "Expert",
          rank: 2,
          totalMatches: 38,
          wins: 30,
          losses: 8,
          winRate: 78.9,
          pointsScored: 723,
          pointsConceded: 512,
          pointDifferential: 211,
        },
        {
          _id: "3",
          name: "Mike Zhang",
          ranking: "Average +",
          eloRating: 1420,
          tier: "Advanced",
          rank: 3,
          totalMatches: 52,
          wins: 35,
          losses: 17,
          winRate: 67.3,
          pointsScored: 856,
          pointsConceded: 734,
          pointDifferential: 122,
        },
        {
          _id: "4",
          name: "Emma Wilson",
          ranking: "Average +",
          eloRating: 1380,
          tier: "Advanced",
          rank: 4,
          totalMatches: 29,
          wins: 19,
          losses: 10,
          winRate: 65.5,
          pointsScored: 445,
          pointsConceded: 398,
          pointDifferential: 47,
        },
        {
          _id: "5",
          name: "David Lee",
          ranking: "Average",
          eloRating: 1250,
          tier: "Intermediate",
          rank: 5,
          totalMatches: 41,
          wins: 24,
          losses: 17,
          winRate: 58.5,
          pointsScored: 678,
          pointsConceded: 645,
          pointDifferential: 33,
        },
      ];

      setTopRankings(mockRankings);
      setTopElo(mockRankings); // Same for demo
    } catch (error) {
      console.error("Error fetching group overview:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <CrownIcon className="w-5 h-5 text-yellow-500" />;
      case 2:
        return <MedalIcon className="w-5 h-5 text-gray-400" />;
      case 3:
        return <AwardIcon className="w-5 h-5 text-orange-600" />;
      default:
        return <StarIcon className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "Grandmaster":
        return "bg-red-500";
      case "Master":
        return "bg-purple-500";
      case "Expert":
        return "bg-blue-500";
      case "Advanced":
        return "bg-green-500";
      case "Intermediate":
        return "bg-yellow-500";
      case "Novice":
        return "bg-orange-500";
      default:
        return "bg-gray-500";
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="animate-pulse">
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-32"></div>
            <div className="h-4 bg-gray-200 rounded w-48"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-24"></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="animate-pulse">
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded w-32"></div>
            <div className="h-4 bg-gray-200 rounded w-48"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-24"></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tighter">Group Overview</h2>
          <p className="text-muted-foreground">
            Top performers and rankings in your group
          </p>
        </div>
        <Button variant="outline" size="sm">
          <TrophyIcon className="w-4 h-4 mr-2" />
          View Full Leaderboard
        </Button>
      </div>

      <Tabs defaultValue="rankings" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="rankings" className="flex items-center gap-2">
            <TargetIcon className="w-4 h-4" />
            Top Rankings
          </TabsTrigger>
          <TabsTrigger value="elo" className="flex items-center gap-2">
            <TrendingUpIcon className="w-4 h-4" />
            Highest ELO
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rankings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrophyIcon className="w-5 h-5" />
                Top 5 Rankings
              </CardTitle>
              <CardDescription>
                Players with the best match performance and win rates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topRankings.map((player, index) => (
                  <div
                    key={player._id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8">
                        {getRankIcon(player.rank)}
                      </div>
                      <Avatar>
                        <AvatarImage src={player.avatarUrl} alt={player.name} />
                        <AvatarFallback>
                          {player.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{player.name}</h4>
                          <Badge variant="outline">{player.ranking}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {player.wins}W/{player.losses}L • {player.totalMatches} matches
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-lg">{player.winRate.toFixed(1)}%</div>
                      <div className="text-sm text-muted-foreground">Win Rate</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="elo" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUpIcon className="w-5 h-5" />
                Highest ELO Ratings
              </CardTitle>
              <CardDescription>
                Players with the highest skill ratings based on match performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topElo.map((player, index) => (
                  <div
                    key={player._id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8">
                        {getRankIcon(player.rank)}
                      </div>
                      <Avatar>
                        <AvatarImage src={player.avatarUrl} alt={player.name} />
                        <AvatarFallback>
                          {player.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{player.name}</h4>
                          <Badge variant="secondary" className="text-xs">
                            {player.tier}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {player.ranking} • {player.totalMatches} matches
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-lg">{player.eloRating}</div>
                      <div className="text-sm text-muted-foreground">ELO Rating</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <UsersIcon className="w-5 h-5" />
              Total Players
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">15</div>
            <p className="text-sm text-muted-foreground">Active members</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TargetIcon className="w-5 h-5" />
              Avg Win Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">68.2%</div>
            <p className="text-sm text-muted-foreground">Group average</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUpIcon className="w-5 h-5" />
              Avg ELO
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,356</div>
            <p className="text-sm text-muted-foreground">Group average</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}