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

// Get session by name (for URL parameter lookup)
export const getSessionByName = query({
  args: {
    sessionName: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_name", (q) => q.eq("name", args.sessionName))
      .first();

    return session;
  },
});

// Get all sessions (for debugging)
export const getAllSessions = query({
  args: {},
  handler: async (ctx) => {
    const sessions = await ctx.db.query("sessions").collect();
    return sessions;
  },
});

// Create a simple test session (minimal dependencies)
export const createSimpleTestSession = mutation({
  args: {
    sessionName: v.string(),
  },
  handler: async (ctx, args) => {
    // First, let's see what's in the database
    const allUsers = await ctx.db.query("users").collect();
    const allGroups = await ctx.db.query("groups").collect();
    const allSessions = await ctx.db.query("sessions").collect();

    console.log("Database state:", {
      usersCount: allUsers.length,
      groupsCount: allGroups.length,
      sessionsCount: allSessions.length,
      existingSessionNames: allSessions.map(s => s.name)
    });

    // Find or create a test user
    let user = allUsers.find(u => u.email === "test@example.com");
    if (!user) {
      if (allUsers.length > 0) {
        user = allUsers[0]; // Use any existing user
        console.log("Using existing user:", user.name);
      } else {
        // Create minimal user (bypass auth for debugging)
        console.log("Creating test user");
        const userId = await ctx.db.insert("users", {
          clerkId: "debug-user",
          email: "test@example.com",
          name: "Debug User",
          ranking: "Average",
          totalMatches: 0,
          wins: 0,
          losses: 0,
          pointsScored: 0,
          pointsConceded: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
        user = await ctx.db.get(userId);
      }
    }

    if (!user) {
      throw new Error("Failed to create or find user");
    }

    // Find or create a test group
    let group = allGroups.find(g => g.inviteCode === "mock-group-1");
    if (!group) {
      if (allGroups.length > 0) {
        group = allGroups[0]; // Use any existing group
        console.log("Using existing group:", group.name);
      } else {
        // Create minimal group
        console.log("Creating test group");
        const groupId = await ctx.db.insert("groups", {
          name: "Debug Group",
          description: "Test group for debugging",
          inviteCode: "mock-group-1",
          createdBy: user._id,
          isActive: true,
          memberCount: 1,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
        group = await ctx.db.get(groupId);
      }
    }

    if (!group) {
      throw new Error("Failed to create or find group");
    }

    // Check if session already exists
    const existingSession = allSessions.find(s => s.name === args.sessionName);
    if (existingSession) {
      console.log("Session already exists:", existingSession._id);
      return existingSession._id;
    }

    // Create the session
    console.log("Creating session:", {
      name: args.sessionName,
      groupId: group._id,
      createdBy: user._id
    });

    const sessionId = await ctx.db.insert("sessions", {
      groupId: group._id,
      name: args.sessionName,
      description: "Test session for debugging",
      sessionDate: "2025-11-09",
      sessionTime: "15:00",
      location: "Test Court",
      sessionType: "doubles",
      maxPlayers: 12,
      minPlayers: 6,
      status: "ready",
      createdBy: user._id,
      votes: 6,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    console.log("Session created with ID:", sessionId);
    return sessionId;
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