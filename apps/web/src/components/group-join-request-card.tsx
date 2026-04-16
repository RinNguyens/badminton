"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CheckIcon, XIcon, MessageCircleIcon, UsersIcon, ClockIcon } from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

interface GroupJoinRequestCardProps {
  groupId: Id<"groups">;
  request: {
    _id: Id<"groupJoinRequests">;
    requesterId: Id<"users">;
    requesterName: string;
    requesterAvatar?: string;
    status: "pending" | "approved" | "rejected";
    positiveVotes: number;
    negativeVotes: number;
    threshold: number;
    message?: string;
    createdAt: number;
    votes: Array<{
      voterId: Id<"users">;
      voterName: string;
      vote: "approve" | "reject";
      votedAt: number;
    }>;
    currentUserVote: "approve" | "reject" | null;
  };
}

export function GroupJoinRequestCard({ groupId, request }: GroupJoinRequestCardProps) {
  const [isVoting, setIsVoting] = useState(false);
  const [showMessageDialog, setShowMessageDialog] = useState(false);

  const voteForJoin = useMutation(api.groups.voteForGroupJoin);

  const handleVote = async (vote: "approve" | "reject") => {
    setIsVoting(true);
    try {
      await voteForJoin({ requestId: request._id, vote });
    } catch (error: any) {
      console.error("Vote error:", error);
      alert(`Error voting: ${error.message}`);
    } finally {
      setIsVoting(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString() + " " + new Date(timestamp).toLocaleTimeString();
  };

  const canVote = request.status === "pending" && !request.currentUserVote;
  const hasVoted = request.currentUserVote !== null;

  const progressPercentage = (request.positiveVotes / request.threshold) * 100;

  return (
    <Card className={`border-l-4 ${
      request.status === "approved" ? "border-l-green-500" :
      request.status === "rejected" ? "border-l-red-500" :
      "border-l-yellow-500"
    }`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={request.requesterAvatar} />
              <AvatarFallback>{request.requesterName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">{request.requesterName}</CardTitle>
              <p className="text-sm text-gray-500">wants to join the group</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={
              request.status === "approved" ? "default" :
              request.status === "rejected" ? "destructive" :
              "secondary"
            }>
              {request.status}
            </Badge>
            {request.message && (
              <Dialog open={showMessageDialog} onOpenChange={setShowMessageDialog}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MessageCircleIcon className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Message from {request.requesterName}</DialogTitle>
                  </DialogHeader>
                  <p className="text-gray-700">{request.message}</p>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {/* Voting Progress */}
          {request.status === "pending" && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Voting Progress</span>
                <span className="text-sm text-gray-500">
                  {request.positiveVotes}/{request.threshold} approvals needed
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(progressPercentage, 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-1 text-xs text-gray-500">
                <span className="text-green-600">{request.positiveVotes} approve</span>
                <span className="text-red-600">{request.negativeVotes} reject</span>
              </div>
            </div>
          )}

          {/* Current User's Vote */}
          {hasVoted && (
            <div className={`p-2 rounded-lg ${
              request.currentUserVote === "approve" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
            }`}>
              <span className="font-medium">
                You voted {request.currentUserVote}
              </span>
            </div>
          )}

          {/* Vote Buttons */}
          {canVote && (
            <div className="flex gap-2">
              <Button
                onClick={() => handleVote("approve")}
                disabled={isVoting}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <CheckIcon className="w-4 h-4 mr-2" />
                {isVoting ? "Voting..." : "Approve"}
              </Button>
              <Button
                onClick={() => handleVote("reject")}
                disabled={isVoting}
                variant="destructive"
                className="flex-1"
              >
                <XIcon className="w-4 h-4 mr-2" />
                {isVoting ? "Voting..." : "Reject"}
              </Button>
            </div>
          )}

          {/* Recent Votes */}
          {request.votes.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <UsersIcon className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium">Recent Votes</span>
              </div>
              <div className="space-y-1">
                {request.votes.slice(-3).reverse().map((vote, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{vote.voterName}</span>
                    <div className="flex items-center gap-1">
                      <Badge variant={vote.vote === "approve" ? "default" : "destructive"}>
                        {vote.vote}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {formatDate(vote.votedAt)}
                      </span>
                    </div>
                  </div>
                ))}
                {request.votes.length > 3 && (
                  <p className="text-xs text-gray-500 text-center">
                    +{request.votes.length - 3} more votes
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Timestamp */}
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <ClockIcon className="w-3 h-3" />
            Requested {formatDate(request.createdAt)}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}