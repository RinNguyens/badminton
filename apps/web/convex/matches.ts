import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Generate matches for teams in a session (round-robin format)
export const generateMatches = mutation({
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
      throw new Error("Only group admins or session creators can generate matches");
    }

    // Get all teams for this session
    const teams = await ctx.db
      .query("teams")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    if (teams.length < 2) {
      throw new Error("Need at least 2 teams to generate matches");
    }

    // Clear existing matches for this session
    const existingMatches = await ctx.db
      .query("matches")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    for (const match of existingMatches) {
      await ctx.db.delete(match._id);
    }

    // Generate round-robin matches
    const matches: any[] = [];
    let matchOrder = 1;

    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        matches.push({
          sessionId: args.sessionId,
          team1Id: teams[i]._id,
          team2Id: teams[j]._id,
          matchStatus: "scheduled" as const,
          matchOrder: matchOrder++,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    }

    // Insert all matches
    const createdMatches = await Promise.all(
      matches.map((match) => ctx.db.insert("matches", match))
    );

    return createdMatches;
  },
});

// Update match score and winner
export const updateMatchScore = mutation({
  args: {
    matchId: v.id("matches"),
    team1Score: v.number(),
    team2Score: v.number(),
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

    const match = await ctx.db.get(args.matchId);
    if (!match) {
      throw new Error("Match not found");
    }

    const session = await ctx.db.get(match.sessionId);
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
      throw new Error("Only group admins or session creators can update match scores");
    }

    // Determine winner
    let winnerTeamId: typeof match.winnerTeamId | undefined;
    let matchStatus: typeof match.matchStatus;

    if (args.team1Score > args.team2Score) {
      winnerTeamId = match.team1Id;
      matchStatus = "completed";
    } else if (args.team2Score > args.team1Score) {
      winnerTeamId = match.team2Id;
      matchStatus = "completed";
    } else {
      winnerTeamId = undefined;
      matchStatus = "completed"; // Tie counts as completed
    }

    // Update match
    const updatedMatch = {
      team1Score: args.team1Score,
      team2Score: args.team2Score,
      winnerTeamId,
      matchStatus,
      endTime: Date.now(),
      updatedAt: Date.now(),
    };

    await ctx.db.patch(args.matchId, updatedMatch);

    return updatedMatch;
  },
});

// Get all matches for a session
export const getMatchesForSession = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const matches = await ctx.db
      .query("matches")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    // Get team details for each match
    const matchesWithTeams = await Promise.all(
      matches.map(async (match) => {
        const team1 = await ctx.db.get(match.team1Id);
        const team2 = await ctx.db.get(match.team2Id);

        // Get player details for each team
        const team1Players = await Promise.all(
          team1?.players.map((playerId) => ctx.db.get(playerId)) || []
        );
        const team2Players = await Promise.all(
          team2?.players.map((playerId) => ctx.db.get(playerId)) || []
        );

        return {
          ...match,
          team1: {
            ...team1,
            players: team1Players.filter(Boolean),
          },
          team2: {
            ...team2,
            players: team2Players.filter(Boolean),
          },
        };
      })
    );

    return matchesWithTeams;
  },
});

// Get match statistics for a session
export const getMatchStats = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const matches = await ctx.db
      .query("matches")
      .withIndex("by_session_id", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    const totalMatches = matches.length;
    const completedMatches = matches.filter(m => m.matchStatus === "completed").length;
    const scheduledMatches = matches.filter(m => m.matchStatus === "scheduled").length;
    const inProgressMatches = matches.filter(m => m.matchStatus === "in_progress").length;

    return {
      totalMatches,
      completedMatches,
      scheduledMatches,
      inProgressMatches,
      completionRate: totalMatches > 0 ? Math.round((completedMatches / totalMatches) * 100) : 0,
    };
  },
});