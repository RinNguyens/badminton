"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GroupJoinRequestCard } from "./group-join-request-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { UsersIcon, UserPlusIcon, CheckCircleIcon, XCircleIcon, ClockIcon, TrophyIcon } from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

interface VotingDashboardProps {
  groupId: Id<"groups">;
  sessionId?: Id<"sessions">;
}

export function VotingDashboard({ groupId, sessionId }: VotingDashboardProps) {
  const [joinMessage, setJoinMessage] = useState("");
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);

  // Group join requests
  const pendingRequests = useQuery(api.groups.getGroupJoinRequests, { groupId, status: "pending" });
  const approvedRequests = useQuery(api.groups.getGroupJoinRequests, { groupId, status: "approved" });
  const rejectedRequests = useQuery(api.groups.getGroupJoinRequests, { groupId, status: "rejected" });

  // Session participants
  const sessionDetails = useQuery(api.sessions.getSessionDetails, sessionId ? { sessionId } : "skip");

  const requestToJoin = useMutation(api.groups.requestToJoinGroup);
  const confirmParticipation = useMutation(api.sessions.confirmParticipation);
  const voteForSession = useMutation(api.sessions.voteForSession);

  const handleRequestToJoin = async () => {
    setIsSubmittingRequest(true);
    try {
      await requestToJoin({ groupId, message: joinMessage || undefined });
      setJoinMessage("");
      setShowJoinDialog(false);
      alert("Join request submitted successfully!");
    } catch (error: any) {
      console.error("Join request error:", error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleConfirmParticipation = async () => {
    if (!sessionId) return;

    try {
      await confirmParticipation({ sessionId });
      alert("Participation confirmed! You're now marked as playing.");
    } catch (error: any) {
      console.error("Confirm participation error:", error);
      alert(`Error: ${error.message}`);
    }
  };

  const handleVoteForSession = async () => {
    if (!sessionId) return;

    try {
      await voteForSession({ sessionId });
      alert("Vote submitted successfully!");
    } catch (error: any) {
      console.error("Vote for session error:", error);
      alert(`Error: ${error.message}`);
    }
  };

  const getUserParticipationStatus = () => {
    if (!sessionDetails?.participants) return null;
    // This would need to be implemented with current user logic
    return sessionDetails.participants.find(p => p.userId === "current_user_id");
  };

  const participationStatus = getUserParticipationStatus();

  return (
    <div className="space-y-6">
      {/* Session Voting Section */}
      {sessionId && sessionDetails && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrophyIcon className="w-5 h-5" />
              Session Participation - {sessionDetails.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Session Stats */}
              <div className="space-y-2">
                <h3 className="font-medium">Session Status</h3>
                <div className="flex items-center gap-2">
                  <Badge variant={sessionDetails.status === "ready" ? "default" : "secondary"}>
                    {sessionDetails.status}
                  </Badge>
                  <span className="text-sm text-gray-500">
                    {sessionDetails.participants?.length || 0} participants
                  </span>
                </div>
              </div>

              {/* Participation Actions */}
              <div className="space-y-2">
                <h3 className="font-medium">Your Participation</h3>
                {participationStatus ? (
                  <div className="space-y-2">
                    <Badge variant={
                      participationStatus.status === "playing" ? "default" :
                      participationStatus.status === "confirmed" ? "secondary" :
                      "outline"
                    }>
                      {participationStatus.status}
                    </Badge>
                    {participationStatus.status !== "playing" && participationStatus.status !== "declined" && (
                      <Button
                        onClick={handleConfirmParticipation}
                        size="sm"
                        className="w-full"
                      >
                        <CheckCircleIcon className="w-4 h-4 mr-2" />
                        Confirm Playing
                      </Button>
                    )}
                  </div>
                ) : (
                  <Button onClick={handleVoteForSession} size="sm" className="w-full">
                    <UserPlusIcon className="w-4 h-4 mr-2" />
                    Join Session
                  </Button>
                )}
              </div>

              {/* Quick Stats */}
              <div className="space-y-2">
                <h3 className="font-medium">Quick Stats</h3>
                <div className="text-sm text-gray-600">
                  <div>Min Players: {sessionDetails.minPlayers}</div>
                  <div>Max Players: {sessionDetails.maxPlayers}</div>
                  <div>Type: {sessionDetails.sessionType}</div>
                </div>
              </div>
            </div>

            {/* Participants List */}
            {sessionDetails.participants && sessionDetails.participants.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <h3 className="font-medium mb-2">Participants</h3>
                <div className="flex flex-wrap gap-2">
                  {sessionDetails.participants.map((participant) => (
                    <div
                      key={participant._id}
                      className="flex items-center gap-2 px-2 py-1 bg-gray-100 rounded-full"
                    >
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={participant.avatarUrl} />
                        <AvatarFallback>{participant.name?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm">{participant.name}</span>
                      <Badge variant={
                        participant.status === "playing" ? "default" :
                        participant.status === "confirmed" ? "secondary" :
                        "outline"
                      }>
                        {participant.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Group Join Requests Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <UsersIcon className="w-5 h-5" />
            Group Join Requests
          </CardTitle>
          <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <UserPlusIcon className="w-4 h-4 mr-2" />
                Request to Join
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Request to Join Group</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="message">Message (optional)</Label>
                  <Textarea
                    id="message"
                    placeholder="Tell the group why you'd like to join..."
                    value={joinMessage}
                    onChange={(e) => setJoinMessage(e.target.value)}
                    rows={3}
                  />
                </div>
                <Button
                  onClick={handleRequestToJoin}
                  disabled={isSubmittingRequest}
                  className="w-full"
                >
                  {isSubmittingRequest ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending" className="flex items-center gap-2">
                Pending
                {pendingRequests && pendingRequests.length > 0 && (
                  <Badge variant="secondary">{pendingRequests.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="approved" className="flex items-center gap-2">
                Approved
                {approvedRequests && approvedRequests.length > 0 && (
                  <Badge variant="default">{approvedRequests.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="rejected" className="flex items-center gap-2">
                Rejected
                {rejectedRequests && rejectedRequests.length > 0 && (
                  <Badge variant="destructive">{rejectedRequests.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="space-y-4 mt-4">
              {pendingRequests && pendingRequests.length > 0 ? (
                pendingRequests.map((request) => (
                  <GroupJoinRequestCard key={request._id} groupId={groupId} request={request} />
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <UsersIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No pending join requests</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="approved" className="space-y-4 mt-4">
              {approvedRequests && approvedRequests.length > 0 ? (
                approvedRequests.map((request) => (
                  <GroupJoinRequestCard key={request._id} groupId={groupId} request={request} />
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircleIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No approved requests</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="rejected" className="space-y-4 mt-4">
              {rejectedRequests && rejectedRequests.length > 0 ? (
                rejectedRequests.map((request) => (
                  <GroupJoinRequestCard key={request._id} groupId={groupId} request={request} />
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <XCircleIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No rejected requests</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}