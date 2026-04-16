import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create a new session
export const createSession = mutation({
  args: {
    groupId: v.id("groups"),
    name: v.string(),
    description: v.optional(v.string()),
    sessionDate: v.string(),
    sessionTime: v.string(),
    location: v.optional(v.string()),
    sessionType: v.union(v.literal("singles"), v.literal("doubles"), v.literal("mixed")),
    maxPlayers: v.number(),
    minPlayers: v.number(),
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

    // Check if user is a member of the group
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("groupId"), args.groupId))
      .first();

    if (!membership) {
      throw new Error("Not a member of this group");
    }

    const now = Date.now();

    const sessionId = await ctx.db.insert("sessions", {
      groupId: args.groupId,
      name: args.name,
      description: args.description,
      sessionDate: args.sessionDate,
      sessionTime: args.sessionTime,
      location: args.location,
      sessionType: args.sessionType,
      maxPlayers: args.maxPlayers,
      minPlayers: Math.max(6, args.minPlayers), // Minimum 6 players
      status: "draft",
      createdBy: user._id,
      votes: 0,
      createdAt: now,
      updatedAt: now,
    });

    return sessionId;
  },
});

// Get sessions for a group
export const getGroupSessions = query({
  args: {
    groupId: v.id("groups"),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("voting"),
        v.literal("ready"),
        v.literal("in_progress"),
        v.literal("completed")
      )
    ),
  },
  handler: async (ctx, args) => {
    let sessionsQuery = ctx.db
      .query("sessions")
      .withIndex("by_group_id", (q) => q.eq("groupId", args.groupId));

    if (args.status) {
      sessionsQuery = sessionsQuery.filter((q) => q.eq(q.field("status"), args.status));
    }

    const sessions = await sessionsQuery.collect();

    // Get creator details for each session
    const sessionsWithCreators = await Promise.all(
      sessions.map(async (session) => {
        const creator = await ctx.db.get(session.createdBy);
        return {
          ...session,
          creatorName: creator?.name || "Unknown",
        };
      })
    );

    return sessionsWithCreators;
  },
});

// Get all sessions (for debugging)
export const getAllSessions = query({
  args: {},
  handler: async (ctx) => {
    const sessions = await ctx.db.query("sessions").collect();

    // Get creator details for each session
    const sessionsWithCreators = await Promise.all(
      sessions.map(async (session) => {
        const creator = await ctx.db.get(session.createdBy);
        const group = await ctx.db.get(session.groupId);
        return {
          ...session,
          creatorName: creator?.name || "Unknown",
          groupName: group?.name || "Unknown Group",
        };
      })
    );

    return sessionsWithCreators;
  },
});


// Get session by name
export const getSessionByName = query({
  args: {
    sessionName: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_name", (q) => q.eq("name", args.sessionName))
      .first();

    if (!session) {
      return null;
    }

    // Get participants
    const participants = await ctx.db
      .query("sessionParticipants")
      .withIndex("by_session_id", (q) => q.eq("sessionId", session._id))
      .collect();

    const participantDetails = await Promise.all(
      participants.map(async (participant) => {
        const user = await ctx.db.get(participant.userId);
        return {
          ...user,
          participationStatus: participant.status,
          votedAt: participant.votedAt,
        };
      })
    );

    // Get group details
    const group = await ctx.db.get(session.groupId);

    return {
      ...session,
      groupName: group?.name || "Unknown Group",
      participants: participantDetails.filter(p => p !== null),
    };
  },
});

// Get session details with participants
export const getSessionDetails = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session) {
      return null;
    }

    // Get participants
    const participants = await ctx.db
      .query("sessionParticipants")
      .withIndex("by_session_id", (q) => q.eq("sessionId", session._id))
      .collect();

    const participantDetails = await Promise.all(
      participants.map(async (participant) => {
        const user = await ctx.db.get(participant.userId);
        return {
          ...user,
          participationStatus: participant.status,
          votedAt: participant.votedAt,
        };
      })
    );

    // Get group details
    const group = await ctx.db.get(session.groupId);

    return {
      ...session,
      groupName: group?.name || "Unknown Group",
      participants: participantDetails.filter(p => p !== null),
    };
  },
});

// Vote to join a session
export const voteForSession = mutation({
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

    if (session.status !== "voting" && session.status !== "draft") {
      throw new Error("Session is not open for voting");
    }

    // Check if user is a member of the group
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("groupId"), session.groupId))
      .first();

    if (!membership) {
      throw new Error("Not a member of this group");
    }

    // Check if user has already voted
    const existingVote = await ctx.db
      .query("sessionParticipants")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("sessionId"), session._id))
      .first();

    if (existingVote) {
      throw new Error("Already voted for this session");
    }

    const now = Date.now();

    // Add vote
    await ctx.db.insert("sessionParticipants", {
      sessionId: session._id,
      userId: user._id,
      status: "voted",
      votedAt: now,
    });

    // Update session vote count
    const newVoteCount = session.votes + 1;
    await ctx.db.patch(session._id, {
      votes: newVoteCount,
      updatedAt: now,
    });

    // Check if session has enough votes to proceed
    if (newVoteCount >= session.minPlayers && newVoteCount <= session.maxPlayers) {
      await ctx.db.patch(session._id, {
        status: "ready",
        updatedAt: now,
      });
    }

    return session._id;
  },
});

// Start a session (move to in_progress)
export const startSession = mutation({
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

    if (session.status !== "ready") {
      throw new Error("Session is not ready to start");
    }

    // Check if user is group admin
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) =>
        q.and(q.eq(q.field("groupId"), session.groupId), q.eq(q.field("role"), "admin"))
      )
      .first();

    if (!membership) {
      throw new Error("Only group admins can start sessions");
    }

    // Update session status
    await ctx.db.patch(session._id, {
      status: "in_progress",
      updatedAt: Date.now(),
    });

    return session._id;
  },
});

// Complete a session
export const completeSession = mutation({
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

    if (session.status !== "in_progress") {
      throw new Error("Session is not in progress");
    }

    // Check if user is group admin
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) =>
        q.and(q.eq(q.field("groupId"), session.groupId), q.eq(q.field("role"), "admin"))
      )
      .first();

    if (!membership) {
      throw new Error("Only group admins can complete sessions");
    }

    // Update session status
    await ctx.db.patch(session._id, {
      status: "completed",
      updatedAt: Date.now(),
    });

    return session._id;
  },
});

// Open session for voting
export const openSessionVoting = mutation({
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

    if (session.status !== "draft") {
      throw new Error("Session is already open for voting");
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
      throw new Error("Only group admins or session creators can open voting");
    }

    // Update session status
    await ctx.db.patch(session._id, {
      status: "voting",
      updatedAt: Date.now(),
    });

    return session._id;
  },
});

// Cancel participation in a session
export const cancelParticipation = mutation({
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

    // Find participation record
    const participation = await ctx.db
      .query("sessionParticipants")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("sessionId"), args.sessionId))
      .first();

    if (!participation) {
      throw new Error("Not participating in this session");
    }

    // Remove participation
    await ctx.db.delete(participation._id);

    // Update session vote count
    const session = await ctx.db.get(args.sessionId);
    if (session) {
      const newVoteCount = Math.max(0, session.votes - 1);

      // Update vote count and possibly status
      const updateData: any = {
        votes: newVoteCount,
        updatedAt: Date.now(),
      };

      // If session was ready but now doesn't have enough players, go back to voting
      if (session.status === "ready" && newVoteCount < session.minPlayers) {
        updateData.status = "voting";
      }

      await ctx.db.patch(session._id, updateData);
    }

    return args.sessionId;
  },
});

// Confirm participation in a session
export const confirmParticipation = mutation({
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

    // Find participation record
    const participation = await ctx.db
      .query("sessionParticipants")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("sessionId"), args.sessionId))
      .first();

    if (!participation) {
      throw new Error("Not participating in this session");
    }

    if (participation.status === "playing") {
      throw new Error("Already confirmed participation");
    }

    if (participation.status === "declined") {
      throw new Error("Cannot confirm after declining");
    }

    const now = Date.now();

    // Update participation status
    await ctx.db.patch(participation._id, {
      status: "playing",
      confirmedAt: now,
    });

    return participation._id;
  },
});