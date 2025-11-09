import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// ELO ranking constants
const K_FACTOR = 32; // How much ratings change after each match
const DEFAULT_RATING = 1200; // Starting ELO rating

// Ranking values for calculating team strength
const RANKING_VALUES = {
  "Fairly Good": 1600,
  "Average +": 1400,
  "Average": 1200,
  "Below Average": 1000,
  "Weak": 800,
  "New Player": 600,
};

// Calculate ELO rating change for a match
export function calculateEloChange(
  playerRating: number,
  opponentRating: number,
  playerWon: boolean
): number {
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const actualScore = playerWon ? 1 : 0;
  return Math.round(K_FACTOR * (actualScore - expectedScore));
}

// Get rating from ranking string
export function getRatingFromRanking(ranking: string): number {
  return RANKING_VALUES[ranking as keyof typeof RANKING_VALUES] || DEFAULT_RATING;
}

// Calculate team average rating
export function calculateTeamRating(players: Array<{ ranking: string; eloRating?: number }>): number {
  if (players.length === 0) return DEFAULT_RATING;

  const totalRating = players.reduce((sum, player) => {
    const rating = player.eloRating || getRatingFromRanking(player.ranking);
    return sum + rating;
  }, 0);

  return Math.round(totalRating / players.length);
}

// Update ELO ratings after a match
export const updateMatchRatings = mutation({
  args: {
    winnerTeamPlayerIds: v.array(v.id("users")),
    loserTeamPlayerIds: v.array(v.id("users")),
  },
  handler: async (ctx, args) => {
    // Get all players involved in the match
    const allPlayerIds = [...args.winnerTeamPlayerIds, ...args.loserTeamPlayerIds];
    const players = await Promise.all(
      allPlayerIds.map(id => ctx.db.get(id))
    );

    const playerUpdates: Array<{ playerId: any; newRating: number }> = [];

    // Calculate team ratings
    const winnerTeam = players.filter(p =>
      args.winnerTeamPlayerIds.includes(p!._id)
    );
    const loserTeam = players.filter(p =>
      args.loserTeamPlayerIds.includes(p!._id)
    );

    const winnerTeamRating = calculateTeamRating(winnerTeam as any[]);
    const loserTeamRating = calculateTeamRating(loserTeam as any[]);

    // Update each player's rating
    for (const playerId of allPlayerIds) {
      const player = players.find(p => p?._id === playerId);
      if (!player) continue;

      const isWinner = args.winnerTeamPlayerIds.includes(playerId);
      const currentRating = player.eloRating || getRatingFromRanking(player.ranking);

      // For team matches, use team averages in ELO calculation
      const opponentRating = isWinner ? loserTeamRating : winnerTeamRating;
      const ratingChange = calculateEloChange(currentRating, opponentRating, isWinner);
      const newRating = Math.max(100, currentRating + ratingChange); // Minimum rating of 100

      playerUpdates.push({
        playerId: player._id,
        newRating,
      });

      // Update player's ELO rating
      await ctx.db.patch(player._id, {
        eloRating: newRating,
        updatedAt: Date.now(),
      });
    }

    return playerUpdates;
  },
});

// Get user rankings with ELO ratings
export const getUserRankings = query({
  args: {
    groupId: v.optional(v.id("groups")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let usersQuery = ctx.db.query("users");

    // If groupId is provided, filter by group membership
    if (args.groupId) {
      const members = await ctx.db
        .query("groupMembers")
        .withIndex("by_group_id", (q) => q.eq("groupId", args.groupId!))
        .collect();

      const userIds = members.map(m => m.userId);
      usersQuery = usersQuery.filter(q =>
        q.or(...userIds.map(id => q.eq(q.field("_id"), id)))
      );
    }

    const users = await usersQuery.collect();

    // Sort by ELO rating (descending)
    const rankedUsers = users
      .map(user => ({
        ...user,
        eloRating: user.eloRating || getRatingFromRanking(user.ranking),
      }))
      .sort((a, b) => b.eloRating - a.eloRating)
      .slice(0, args.limit || undefined);

    return rankedUsers.map((user, index) => ({
      ...user,
      rank: index + 1,
      tier: getEloTier(user.eloRating),
    }));
  },
});

// Get ELO tier based on rating
function getEloTier(rating: number): string {
  if (rating >= 2000) return "Grandmaster";
  if (rating >= 1800) return "Master";
  if (rating >= 1600) return "Expert";
  if (rating >= 1400) return "Advanced";
  if (rating >= 1200) return "Intermediate";
  if (rating >= 1000) return "Novice";
  return "Beginner";
}

// Get top players in a group
export const getTopPlayers = query({
  args: {
    groupId: v.id("groups"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 5;

    let usersQuery = ctx.db.query("users");

    // If groupId is provided, filter by group membership
    if (args.groupId) {
      const members = await ctx.db
        .query("groupMembers")
        .withIndex("by_group_id", (q) => q.eq("groupId", args.groupId!))
        .collect();

      const userIds = members.map(m => m.userId);
      usersQuery = usersQuery.filter(q =>
        q.or(...userIds.map(id => q.eq(q.field("_id"), id)))
      );
    }

    const users = await usersQuery.collect();

    return users.map((user: any, index: number) => ({
      rank: index + 1,
      tier: getEloTier(user.eloRating || 0),
      eloRating: user.eloRating || 0,
      ...user,
    }));
  },
});

// Get player statistics
export const getPlayerStats = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const player = await ctx.db.get(args.userId);
    if (!player) return null;

    const eloRating = player.eloRating || getRatingFromRanking(player.ranking);
    const tier = getEloTier(eloRating);

    return {
      name: player.name,
      ranking: player.ranking,
      eloRating,
      tier,
      totalMatches: player.totalMatches,
      wins: player.wins,
      losses: player.losses,
      winRate: player.totalMatches > 0 ? (player.wins / player.totalMatches) * 100 : 0,
      pointsScored: player.pointsScored,
      pointsConceded: player.pointsConceded,
      pointDifferential: player.pointsScored - player.pointsConceded,
    };
  },
});