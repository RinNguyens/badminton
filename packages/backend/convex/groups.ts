import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

// Generate a unique invite code
function generateInviteCode(): string {
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return code;
}

// Create a new group
export const createGroup = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Get user profile
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (!user) {
      throw new Error("User profile not found");
    }

    let inviteCode: string;
    let codeExists = true;

    // Generate unique invite code
    do {
      inviteCode = generateInviteCode();
      const existing = await ctx.db
        .query("groups")
        .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
        .first();
      codeExists = existing !== null;
    } while (codeExists);

    const now = Date.now();

    // Create group
    const groupId = await ctx.db.insert("groups", {
      name: args.name,
      description: args.description,
      inviteCode,
      createdBy: user._id,
      isActive: true,
      memberCount: 1,
      createdAt: now,
      updatedAt: now,
    });

    // Add creator as admin member
    await ctx.db.insert("groupMembers", {
      groupId,
      userId: user._id,
      role: "admin",
      joinedAt: now,
    });

    return groupId;
  },
});

// Get group by invite code
export const getGroupByInviteCode = query({
  args: {
    inviteCode: v.string(),
  },
  handler: async (ctx, args) => {
    const group = await ctx.db
      .query("groups")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", args.inviteCode))
      .first();

    return group;
  },
});

// Join a group via invite code
export const joinGroup = mutation({
  args: {
    inviteCode: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Get user profile
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (!user) {
      throw new Error("User profile not found");
    }

    // Get group by invite code
    const group = await ctx.db
      .query("groups")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", args.inviteCode))
      .first();

    if (!group) {
      throw new Error("Invalid invite code");
    }

    if (!group.isActive) {
      throw new Error("Group is not active");
    }

    // Check if user is already a member
    const existingMembership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("groupId"), group._id))
      .first();

    if (existingMembership) {
      throw new Error("Already a member of this group");
    }

    const now = Date.now();

    // Add user to group
    await ctx.db.insert("groupMembers", {
      groupId: group._id,
      userId: user._id,
      role: "member",
      joinedAt: now,
    });

    // Update group member count
    await ctx.db.patch(group._id, {
      memberCount: group.memberCount + 1,
      updatedAt: now,
    });

    return group._id;
  },
});

// Get user's groups
export const getUserGroups = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (!user) {
      return [];
    }

    const memberships = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .collect();

    const groups = await Promise.all(
      memberships.map(async (membership) => {
        const group = await ctx.db.get(membership.groupId);
        return {
          ...group,
          membershipRole: membership.role,
          joinedAt: membership.joinedAt,
        };
      })
    );

    return groups.filter(group => group !== null);
  },
});

// Get group details with members
export const getGroupDetails = query({
  args: {
    groupId: v.id("groups"),
  },
  handler: async (ctx, args) => {
    const group = await ctx.db.get(args.groupId);
    if (!group) {
      return null;
    }

    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_id", (q) => q.eq("groupId", group._id))
      .collect();

    const memberDetails = await Promise.all(
      members.map(async (member) => {
        const user = await ctx.db.get(member.userId);
        return {
          ...user,
          role: member.role,
          joinedAt: member.joinedAt,
        };
      })
    );

    return {
      ...group,
      members: memberDetails.filter(member => member !== null),
    };
  },
});

// Leave a group
export const leaveGroup = mutation({
  args: {
    groupId: v.id("groups"),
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

    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    // Check if user is a member
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("groupId"), group._id))
      .first();

    if (!membership) {
      throw new Error("Not a member of this group");
    }

    // Remove membership
    await ctx.db.delete(membership._id);

    // Update group member count
    await ctx.db.patch(group._id, {
      memberCount: Math.max(0, group.memberCount - 1),
      updatedAt: Date.now(),
    });

    return group._id;
  },
});

// Update group details (admin only)
export const updateGroup = mutation({
  args: {
    groupId: v.id("groups"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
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

    // Check if user is admin of the group
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) =>
        q.and(q.eq(q.field("groupId"), args.groupId), q.eq(q.field("role"), "admin"))
      )
      .first();

    if (!membership) {
      throw new Error("Only group admins can update group details");
    }

    const updateData: any = {
      updatedAt: Date.now(),
    };

    if (args.name !== undefined) updateData.name = args.name;
    if (args.description !== undefined) updateData.description = args.description;
    if (args.isActive !== undefined) updateData.isActive = args.isActive;

    await ctx.db.patch(args.groupId, updateData);

    return args.groupId;
  },
});

// Request to join a group with voting
export const requestToJoinGroup = mutation({
  args: {
    groupId: v.id("groups"),
    message: v.optional(v.string()),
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

    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    if (!group.isActive) {
      throw new Error("Group is not active");
    }

    // Check if user is already a member
    const existingMembership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("groupId"), group._id))
      .first();

    if (existingMembership) {
      throw new Error("Already a member of this group");
    }

    // Check if there's already a pending request
    const existingRequest = await ctx.db
      .query("groupJoinRequests")
      .withIndex("by_requester", (q) => q.eq("requesterId", user._id))
      .filter((q) =>
        q.and(q.eq(q.field("groupId"), group._id), q.eq(q.field("status"), "pending"))
      )
      .first();

    if (existingRequest) {
      throw new Error("Join request already pending");
    }

    const now = Date.now();

    // Calculate voting threshold (simple majority of existing members)
    const currentMembers = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_id", (q) => q.eq("groupId", group._id))
      .collect();

    const threshold = Math.ceil((currentMembers.length + 1) / 2); // +1 to include requester if approved

    // Create join request
    const requestId = await ctx.db.insert("groupJoinRequests", {
      groupId: group._id,
      requesterId: user._id,
      status: "pending",
      positiveVotes: 0,
      negativeVotes: 0,
      totalMembers: currentMembers.length,
      threshold: threshold,
      message: args.message,
      createdAt: now,
      updatedAt: now,
    });

    return requestId;
  },
});

// Vote on a group join request
export const voteForGroupJoin = mutation({
  args: {
    requestId: v.id("groupJoinRequests"),
    vote: v.union(v.literal("approve"), v.literal("reject")),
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

    const request = await ctx.db.get(args.requestId);
    if (!request) {
      throw new Error("Join request not found");
    }

    if (request.status !== "pending") {
      throw new Error("Request is no longer pending");
    }

    // Check if user is a member of the group
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("groupId"), request.groupId))
      .first();

    if (!membership) {
      throw new Error("Only group members can vote on join requests");
    }

    // Check if user has already voted
    const existingVote = await ctx.db
      .query("groupJoinVotes")
      .withIndex("by_voter_id", (q) => q.eq("voterId", user._id))
      .filter((q) => q.eq(q.field("requestId"), request._id))
      .first();

    if (existingVote) {
      throw new Error("Already voted on this request");
    }

    const now = Date.now();

    // Add the vote
    await ctx.db.insert("groupJoinVotes", {
      requestId: request._id,
      voterId: user._id,
      vote: args.vote,
      votedAt: now,
    });

    // Update request vote counts
    const positiveVotes = args.vote === "approve" ? request.positiveVotes + 1 : request.positiveVotes;
    const negativeVotes = args.vote === "reject" ? request.negativeVotes + 1 : request.negativeVotes;

    await ctx.db.patch(request._id, {
      positiveVotes,
      negativeVotes,
      updatedAt: now,
    });

    // Check if we have enough votes to make a decision
    const totalVotes = positiveVotes + negativeVotes;

    // Auto-approve if threshold reached
    if (positiveVotes >= request.threshold) {
      await processGroupJoinApproval(ctx, request._id);
    }
    // Auto-reject if impossible to reach threshold
    else if (negativeVotes > (request.totalMembers - request.threshold) + 1) {
      await ctx.db.patch(request._id, {
        status: "rejected",
        updatedAt: now,
      });
    }

    return request._id;
  },
});

// Helper function to process approved join requests
async function processGroupJoinApproval(ctx: any, requestId: any) {
  const request = await ctx.db.get(requestId);
  if (!request) return;

  const now = Date.now();

  // Add user to group as member
  await ctx.db.insert("groupMembers", {
    groupId: request.groupId,
    userId: request.requesterId,
    role: "member",
    joinedAt: now,
  });

  // Update group member count
  const group = await ctx.db.get(request.groupId);
  if (group) {
    await ctx.db.patch(group._id, {
      memberCount: group.memberCount + 1,
      updatedAt: now,
    });
  }

  // Update request status
  await ctx.db.patch(requestId, {
    status: "approved",
    updatedAt: now,
  });
}

// Get pending join requests for a group
export const getGroupJoinRequests = query({
  args: {
    groupId: v.id("groups"),
    status: v.optional(v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();

    if (!user) {
      return [];
    }

    // Check if user is a member of the group
    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .filter((q) => q.eq(q.field("groupId"), args.groupId))
      .first();

    if (!membership) {
      return [];
    }

    let requestsQuery = ctx.db
      .query("groupJoinRequests")
      .withIndex("by_group_id", (q) => q.eq("groupId", args.groupId));

    if (args.status) {
      requestsQuery = requestsQuery.filter((q) => q.eq(q.field("status"), args.status));
    }

    const requests = await requestsQuery.collect();

    // Get requester and vote details for each request
    const requestsWithDetails = await Promise.all(
      requests.map(async (request) => {
        const requester = await ctx.db.get(request.requesterId);

        // Get votes for this request
        const votes = await ctx.db
          .query("groupJoinVotes")
          .withIndex("by_request_id", (q) => q.eq("requestId", request._id))
          .collect();

        const voteDetails = await Promise.all(
          votes.map(async (vote) => {
            const voter = await ctx.db.get(vote.voterId);
            return {
              voterId: vote.voterId,
              voterName: voter?.name || "Unknown",
              vote: vote.vote,
              votedAt: vote.votedAt,
            };
          })
        );

        // Check if current user has voted
        const currentUserVote = votes.find(v => v.voterId === user._id);

        return {
          ...request,
          requesterName: requester?.name || "Unknown",
          requesterAvatar: requester?.avatarUrl,
          votes: voteDetails,
          currentUserVote: currentUserVote?.vote || null,
        };
      })
    );

    return requestsWithDetails;
  },
});