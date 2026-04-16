import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
	// User profiles and player rankings
	users: defineTable({
		clerkId: v.string(),
		email: v.string(),
		name: v.string(),
		avatarUrl: v.optional(v.string()),
		ranking: v.union(
			v.literal("Fairly Good"),
			v.literal("Average +"),
			v.literal("Average"),
			v.literal("Below Average"),
			v.literal("Weak"),
			v.literal("New Player")
		),
		eloRating: v.optional(v.number()), // ELO rating for more precise ranking
		totalMatches: v.number(),
		wins: v.number(),
		losses: v.number(),
		pointsScored: v.number(),
		pointsConceded: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_clerk_id", ["clerkId"]),

	// Badminton groups
	groups: defineTable({
		name: v.string(),
		description: v.optional(v.string()),
		inviteCode: v.string(), // Unique code for group invites
		createdBy: v.id("users"), // Clerk ID of group creator
		isActive: v.boolean(),
		memberCount: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_invite_code", ["inviteCode"]),

	// Group memberships
	groupMembers: defineTable({
		groupId: v.id("groups"),
		userId: v.id("users"),
		role: v.union(v.literal("admin"), v.literal("member")),
		joinedAt: v.number(),
	}).index("by_group_id", ["groupId"])
	 .index("by_user_id", ["userId"]),

	// Group join requests with voting
	groupJoinRequests: defineTable({
		groupId: v.id("groups"),
		requesterId: v.id("users"),
		status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
		positiveVotes: v.number(), // Number of members who voted to approve
		negativeVotes: v.number(), // Number of members who voted to reject
		totalMembers: v.number(), // Total members who can vote
		threshold: v.number(), // Minimum positive votes needed to approve
		message: v.optional(v.string()), // Optional message from requester
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_group_id", ["groupId"])
	 .index("by_status", ["status"])
	 .index("by_requester", ["requesterId"]),

	// Individual votes for group join requests
	groupJoinVotes: defineTable({
		requestId: v.id("groupJoinRequests"),
		voterId: v.id("users"),
		vote: v.union(v.literal("approve"), v.literal("reject")),
		votedAt: v.number(),
	}).index("by_request_id", ["requestId"])
	 .index("by_voter_id", ["voterId"]),

	// Badminton sessions
	sessions: defineTable({
		groupId: v.id("groups"),
		name: v.string(),
		description: v.optional(v.string()),
		sessionDate: v.string(), // ISO date string
		sessionTime: v.string(), // Time string
		location: v.optional(v.string()),
		sessionType: v.union(v.literal("singles"), v.literal("doubles"), v.literal("mixed")),
		maxPlayers: v.number(),
		minPlayers: v.number(),
		status: v.union(
			v.literal("draft"),
			v.literal("voting"),
			v.literal("ready"),
			v.literal("in_progress"),
			v.literal("completed")
		),
		createdBy: v.id("users"),
		votes: v.number(), // Number of members who voted to join
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_group_id", ["groupId"])
	 .index("by_status", ["status"])
	 .index("by_name", ["name"]),

	// Session participation (voting and confirmation)
	sessionParticipants: defineTable({
		sessionId: v.id("sessions"),
		userId: v.id("users"),
		status: v.union(v.literal("voted"), v.literal("confirmed"), v.literal("playing"), v.literal("declined")),
		votedAt: v.number(),
		confirmedAt: v.optional(v.number()), // When user confirmed they're actually playing
	}).index("by_session_id", ["sessionId"])
	 .index("by_user_id", ["userId"])
	 .index("by_status", ["status"]),

	// Teams generated for sessions
	teams: defineTable({
		sessionId: v.id("sessions"),
		teamName: v.string(),
		teamNumber: v.number(),
		players: v.array(v.id("users")), // Array of player IDs (1 for singles, 2 for doubles)
		teamRanking: v.number(), // Average ranking of team members
		createdAt: v.number(),
	}).index("by_session_id", ["sessionId"]),

	// Matches within sessions
	matches: defineTable({
		sessionId: v.id("sessions"),
		team1Id: v.id("teams"),
		team2Id: v.id("teams"),
		courtNumber: v.optional(v.number()),
		matchStatus: v.union(
			v.literal("scheduled"),
			v.literal("in_progress"),
			v.literal("completed"),
			v.literal("cancelled")
		),
		team1Score: v.optional(v.number()),
		team2Score: v.optional(v.number()),
		winnerTeamId: v.optional(v.id("teams")),
		matchOrder: v.number(), // Order in which matches should be played
		startTime: v.optional(v.number()),
		endTime: v.optional(v.number()),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_session_id", ["sessionId"])
	 .index("by_status", ["matchStatus"])
});