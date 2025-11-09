import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Player ranking values with numeric equivalents for calculations
const RANKING_VALUES = {
  "Fairly Good": 6,
  "Average +": 5,
  "Average": 4,
  "Below Average": 3,
  "Weak": 2,
  "New Player": 1,
};

// Get current user profile
export const getCurrentUser = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    return user;
  },
});

// Create or update user profile
export const upsertUser = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
    ranking: v.union(
      v.literal("Fairly Good"),
      v.literal("Average +"),
      v.literal("Average"),
      v.literal("Below Average"),
      v.literal("Weak"),
      v.literal("New Player")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    const now = Date.now();

    if (existingUser) {
      // Update existing user
      await ctx.db.patch(existingUser._id, {
        name: args.name,
        email: args.email,
        avatarUrl: args.avatarUrl,
        ranking: args.ranking,
        updatedAt: now,
      });
      return existingUser._id;
    } else {
      // Create new user
      return await ctx.db.insert("users", {
        clerkId: userId,
        name: args.name,
        email: args.email,
        avatarUrl: args.avatarUrl,
        ranking: args.ranking,
        totalMatches: 0,
        wins: 0,
        losses: 0,
        pointsScored: 0,
        pointsConceded: 0,
        createdAt: now,
        updatedAt: now,
      });
    }
  },
});

// Update user ranking
export const updateRanking = mutation({
  args: {
    ranking: v.union(
      v.literal("Fairly Good"),
      v.literal("Average +"),
      v.literal("Average"),
      v.literal("Below Average"),
      v.literal("Weak"),
      v.literal("New Player")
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
      throw new Error("User not found");
    }

    await ctx.db.patch(user._id, {
      ranking: args.ranking,
      updatedAt: Date.now(),
    });

    return user._id;
  },
});

// Get user by ID
export const getUserById = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    return user;
  },
});

// Search users by name or email
export const searchUsers = query({
  args: {
    searchTerm: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 10;
    const searchTerm = args.searchTerm.toLowerCase();

    // Get all users and filter (since Convex doesn't have text search)
    const allUsers = await ctx.db.query("users").collect();

    const filteredUsers = allUsers
      .filter(user =>
        user.name.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm)
      )
      .slice(0, limit);

    return filteredUsers;
  },
});

// Get user statistics
export const getUserStats = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return null;

    return {
      totalMatches: user.totalMatches,
      wins: user.wins,
      losses: user.losses,
      winRate: user.totalMatches > 0 ? (user.wins / user.totalMatches) * 100 : 0,
      pointsScored: user.pointsScored,
      pointsConceded: user.pointsConceded,
      pointDifferential: user.pointsScored - user.pointsConceded,
      ranking: user.ranking,
    };
  },
});

// Update match results for users
export const updateUserMatchStats = mutation({
  args: {
    userIds: v.array(v.id("users")),
    isWin: v.boolean(),
    pointsScored: v.number(),
    pointsConceded: v.number(),
  },
  handler: async (ctx, args) => {
    for (const userId of args.userIds) {
      const user = await ctx.db.get(userId);
      if (!user) continue;

      await ctx.db.patch(userId, {
        totalMatches: user.totalMatches + 1,
        wins: args.isWin ? user.wins + 1 : user.wins,
        losses: args.isWin ? user.losses : user.losses + 1,
        pointsScored: user.pointsScored + args.pointsScored,
        pointsConceded: user.pointsConceded + args.pointsConceded,
        updatedAt: Date.now(),
      });
    }
  },
});