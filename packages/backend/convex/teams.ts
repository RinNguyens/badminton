import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const generateTeams = mutation({
  args: {
    sessionId: v.id("sessions"),
    algorithm: v.union(
      v.literal("balanced"),
      v.literal("random"),
      v.literal("skill_based")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (!user) {
      throw new Error("User profile not found");
    }

    const session = await ctx.db.get(args.sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    // Check if user is group admin or session creator
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) =>
        q.and(
          q.eq(q.field("groupId"), session.groupId),
          q.or(q.eq(q.field("role"), "admin"), q.eq(q.field("userId"), session.createdBy))
        )
      )
      .first();

    if (!membership) {
      throw new Error("Only group admins or session creators can generate teams");
    }

    // Get only confirmed participants for this session (status = "playing")
    const participants = await ctx.db
      .query("sessionParticipants")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .filter((q) => q.eq(q.field("status"), "playing"))
      .collect();

    if (participants.length < session.minPlayers) {
      throw new Error(`Not enough confirmed players (${participants.length}/${session.minPlayers}) to generate teams. Participants must first confirm they're playing.`);
    }

    // Get player details including ELO ratings
    const players = await Promise.all(
      participants.map(async (participant) => {
        const player = await ctx.db.get(participant.userId);
        return {
          _id: participant.userId,
          name: player?.name || "Unknown",
          eloRating: player?.eloRating || 1000,
          ranking: player?.ranking || "New Player",
        };
      })
    );

    // Generate teams based on the selected algorithm
    const teams = await generateTeamsByAlgorithm(players, session.sessionType, args.algorithm);

    // Clear existing teams for this session
    const existingTeams = await ctx.db
      .query("teams")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    for (const team of existingTeams) {
      await ctx.db.delete(team._id);
    }

    // Save new teams
    const teamIds = [];
    for (let i = 0; i < teams.length; i++) {
      const teamId = await ctx.db.insert("teams", {
        sessionId: args.sessionId,
        teamName: `Team ${String.fromCharCode(65 + i)}`, // Team A, Team B, etc.
        teamNumber: i + 1,
        players: teams[i].players,
        teamRanking: teams[i].averageRating,
        createdAt: Date.now(),
      });
      teamIds.push(teamId);
    }

    return {
      teamIds,
      teamCount: teams.length,
      playersPerTeam: session.sessionType === "singles" ? 1 : 2,
    };
  },
});

export const getTeamsForSession = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const teams = await ctx.db
      .query("teams")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    // Get player details for each team
    const teamsWithPlayers = await Promise.all(
      teams.map(async (team) => {
        const players = await Promise.all(
          team.players.map(async (playerId) => {
            const player = await ctx.db.get(playerId);
            return {
              _id: player?._id,
              name: player?.name || "Unknown",
              avatarUrl: player?.avatarUrl,
              eloRating: player?.eloRating || 1000,
              ranking: player?.ranking || "New Player",
            };
          })
        );

        return {
          ...team,
          players,
        };
      })
    );

    return teamsWithPlayers;
  },
});

// Team generation algorithms
async function generateTeamsByAlgorithm(
  players: Array<{ _id: any; name: string; eloRating: number; ranking: string }>,
  sessionType: "singles" | "doubles" | "mixed",
  algorithm: "balanced" | "random" | "skill_based"
) {
  const playersPerTeam = sessionType === "singles" ? 1 : 2;
  const numberOfTeams = Math.floor(players.length / playersPerTeam);

  switch (algorithm) {
    case "balanced":
      return generateBalancedTeams(players, numberOfTeams, playersPerTeam);
    case "skill_based":
      return generateSkillBasedTeams(players, numberOfTeams, playersPerTeam);
    case "random":
      return generateRandomTeams(players, numberOfTeams, playersPerTeam);
    default:
      return generateBalancedTeams(players, numberOfTeams, playersPerTeam);
  }
}

function generateBalancedTeams(
  players: Array<{ _id: any; name: string; eloRating: number; ranking: string }>,
  numberOfTeams: number,
  playersPerTeam: number
) {
  // Sort players by ELO rating
  const sortedPlayers = [...players].sort((a, b) => b.eloRating - a.eloRating);
  const teams: Array<{ players: any[]; averageRating: number }> = [];

  // Create empty teams
  for (let i = 0; i < numberOfTeams; i++) {
    teams.push({
      players: [],
      averageRating: 0,
    });
  }

  // Distribute players using snake draft for balanced teams
  let playerIndex = 0;
  for (let round = 0; round < playersPerTeam; round++) {
    for (let teamIndex = 0; teamIndex < numberOfTeams; teamIndex++) {
      const actualTeamIndex = round % 2 === 0 ? teamIndex : numberOfTeams - 1 - teamIndex;

      if (playerIndex < sortedPlayers.length) {
        teams[actualTeamIndex].players.push(sortedPlayers[playerIndex]._id);
        playerIndex++;
      }
    }
  }

  // Calculate average ratings
  for (const team of teams) {
    const teamPlayerRatings = team.players.map(playerId => {
      const player = players.find(p => p._id === playerId);
      return player?.eloRating || 1000;
    });
    team.averageRating = teamPlayerRatings.reduce((sum, rating) => sum + rating, 0) / teamPlayerRatings.length;
  }

  return teams;
}

function generateSkillBasedTeams(
  players: Array<{ _id: any; name: string; eloRating: number; ranking: string }>,
  numberOfTeams: number,
  playersPerTeam: number
) {
  // Group players by skill level
  const skillGroups = {
    expert: players.filter(p => p.eloRating >= 1600),
    advanced: players.filter(p => p.eloRating >= 1400 && p.eloRating < 1600),
    intermediate: players.filter(p => p.eloRating >= 1200 && p.eloRating < 1400),
    beginner: players.filter(p => p.eloRating < 1200),
  };

  const teams: Array<{ players: any[]; averageRating: number }> = [];

  // Create empty teams
  for (let i = 0; i < numberOfTeams; i++) {
    teams.push({
      players: [],
      averageRating: 0,
    });
  }

  // Distribute players evenly across teams based on skill
  const allPlayers = [
    ...skillGroups.expert,
    ...skillGroups.advanced,
    ...skillGroups.intermediate,
    ...skillGroups.beginner,
  ];

  // Simple round-robin distribution
  for (let i = 0; i < allPlayers.length; i++) {
    const teamIndex = i % numberOfTeams;
    if (teams[teamIndex].players.length < playersPerTeam) {
      teams[teamIndex].players.push(allPlayers[i]._id);
    }
  }

  // Calculate average ratings
  for (const team of teams) {
    const teamPlayerRatings = team.players.map(playerId => {
      const player = players.find(p => p._id === playerId);
      return player?.eloRating || 1000;
    });
    team.averageRating = teamPlayerRatings.reduce((sum, rating) => sum + rating, 0) / teamPlayerRatings.length;
  }

  return teams;
}

function generateRandomTeams(
  players: Array<{ _id: any; name: string; eloRating: number; ranking: string }>,
  numberOfTeams: number,
  playersPerTeam: number
) {
  // Shuffle players randomly
  const shuffledPlayers = [...players].sort(() => Math.random() - 0.5);
  const teams: Array<{ players: any[]; averageRating: number }> = [];

  // Create teams from shuffled players
  for (let i = 0; i < numberOfTeams; i++) {
    const teamPlayers = shuffledPlayers
      .slice(i * playersPerTeam, (i + 1) * playersPerTeam)
      .map(player => player._id);

    const teamPlayerRatings = shuffledPlayers
      .slice(i * playersPerTeam, (i + 1) * playersPerTeam)
      .map(player => player.eloRating);

    teams.push({
      players: teamPlayers,
      averageRating: teamPlayerRatings.reduce((sum, rating) => sum + rating, 0) / teamPlayerRatings.length,
    });
  }

  return teams;
}

export const getTeamBalanceAnalysis = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const teams = await ctx.db
      .query("teams")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    if (teams.length === 0) {
      return null;
    }

    const ratings = teams.map((team: any) => team.averageRating);
    const maxRating = Math.max(...ratings);
    const minRating = Math.min(...ratings);
    const avgRating = ratings.reduce((sum: any, rating: any) => sum + rating, 0) / ratings.length;

    return {
      teamCount: teams.length,
      averageRating: Math.round(avgRating),
      ratingDifference: Math.round(maxRating - minRating),
      balanceScore: Math.round((1 - (maxRating - minRating) / avgRating) * 100),
      teams: teams.map((team: any) => ({
        teamName: team.teamName,
        averageRating: Math.round(team.averageRating),
        playersCount: team.players.length,
      })),
    };
  },
});

export const deleteTeams = mutation({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (!user) {
      throw new Error("User profile not found");
    }

    const session = await ctx.db.get(args.sessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    // Check if user is group admin or session creator
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) =>
        q.and(
          q.eq(q.field("groupId"), session.groupId),
          q.or(q.eq(q.field("role"), "admin"), q.eq(q.field("userId"), session.createdBy))
        )
      )
      .first();

    if (!membership) {
      throw new Error("Only group admins or session creators can delete teams");
    }

    // Delete all teams for this session
    const existingTeams = await ctx.db
      .query("teams")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    for (const team of existingTeams) {
      await ctx.db.delete(team._id);
    }

    return { deletedCount: existingTeams.length };
  },
});