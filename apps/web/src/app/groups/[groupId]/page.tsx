"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ArrowLeftIcon,
  UsersIcon,
  CalendarIcon,
  SettingsIcon,
  CopyIcon,
  CheckIcon,
  UserIcon,
  CrownIcon,
  TrophyIcon,
  TargetIcon,
  CalendarDaysIcon
} from "lucide-react";
import { GroupOverview } from "@/components/group-overview";
import { CreateSessionModal } from "@/components/create-session-modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";

interface GroupMember {
  _id: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  ranking: string;
  eloRating?: number;
  tier?: string;
  role: "admin" | "member";
  joinedAt: number;
  totalMatches: number;
  wins: number;
  losses: number;
}

interface Group {
  _id: string;
  name: string;
  description?: string;
  inviteCode: string;
  memberCount: number;
  createdAt: number;
  membershipRole: "admin" | "member";
  joinedAt: number;
  members: GroupMember[];
}

export default function GroupDetailsPage() {
  const { isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const groupId = params.groupId as string;

  useEffect(() => {
    if (isSignedIn && groupId) {
      fetchGroupDetails();
    }
  }, [isSignedIn, groupId]);

  const fetchGroupDetails = async () => {
    try {
      // This will be replaced with actual Convex query
      // const groupData = await getGroupDetails(groupId);

      // Mock data for now
      const mockGroup: Group | null = {
        _id: groupId,
        name: "Weekend Warriors",
        description: "Competitive weekend badminton for experienced players",
        inviteCode: "WKND123",
        memberCount: 12,
        createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
        membershipRole: "admin",
        joinedAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
        members: [
          {
            _id: "1",
            name: "Alex Chen",
            avatarUrl: "",
            ranking: "Fairly Good",
            eloRating: 1650,
            tier: "Expert",
            role: "admin",
            joinedAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
            totalMatches: 45,
            wins: 38,
            losses: 7,
          },
          {
            _id: "2",
            name: "Sarah Johnson",
            avatarUrl: "",
            ranking: "Fairly Good",
            eloRating: 1580,
            tier: "Expert",
            role: "member",
            joinedAt: Date.now() - 25 * 24 * 60 * 60 * 1000,
            totalMatches: 38,
            wins: 30,
            losses: 8,
          },
          {
            _id: "3",
            name: "Mike Zhang",
            avatarUrl: "",
            ranking: "Average +",
            eloRating: 1420,
            tier: "Advanced",
            role: "member",
            joinedAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
            totalMatches: 52,
            wins: 35,
            losses: 17,
          },
          {
            _id: "4",
            name: "Emma Wilson",
            avatarUrl: "",
            ranking: "Average +",
            eloRating: 1380,
            tier: "Advanced",
            role: "member",
            joinedAt: Date.now() - 15 * 24 * 60 * 60 * 1000,
            totalMatches: 29,
            wins: 19,
            losses: 10,
          },
          {
            _id: "5",
            name: "David Lee",
            avatarUrl: "",
            ranking: "Average",
            eloRating: 1250,
            tier: "Intermediate",
            role: "member",
            joinedAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
            totalMatches: 41,
            wins: 24,
            losses: 17,
          },
        ],
      };
      setGroup(mockGroup);
    } catch (error) {
      console.error("Error fetching group details:", error);
    } finally {
      setLoading(false);
    }
  };

  const copyInviteCode = async () => {
    if (group?.inviteCode) {
      try {
        await navigator.clipboard.writeText(group.inviteCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (error) {
        console.error("Failed to copy invite code:", error);
      }
    }
  };

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to view group details.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
          <div className="h-48 bg-gray-200 rounded mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Group Not Found</CardTitle>
            <CardDescription>
              The group you're looking for doesn't exist or you don't have access to it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => window.location.href = "/groups"}>
              Back to Groups
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => window.location.href = "/groups"}
          className="flex items-center gap-2 text-sm"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Groups
        </Button>
      </div>

      <div className="space-y-6">
        {/* Group Header */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <CardTitle className="text-2xl">{group.name}</CardTitle>
                  {group.membershipRole === "admin" && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <CrownIcon className="w-3 h-3" />
                      Admin
                    </Badge>
                  )}
                </div>
                {group.description && (
                  <CardDescription className="text-base">
                    {group.description}
                  </CardDescription>
                )}
              </div>
              <div className="flex gap-2">
                {group.membershipRole === "admin" && (
                  <CreateSessionModal
                    groupId={group._id}
                    groupName={group.name}
                    trigger={
                      <Button variant="outline">
                        <CalendarDaysIcon className="w-4 h-4 mr-2" />
                        Create Session
                      </Button>
                    }
                  />
                )}
                <Button onClick={() => window.location.href = `/groups/${group._id}/sessions`}>
                  <CalendarDaysIcon className="w-4 h-4 mr-2" />
                  View Sessions
                </Button>
                {group.membershipRole === "admin" && (
                  <Button variant="outline" size="icon">
                    <SettingsIcon className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-muted rounded-lg">
                <UsersIcon className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <div className="text-2xl font-bold">{group.memberCount}</div>
                <div className="text-sm text-muted-foreground">Members</div>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <CalendarIcon className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <div className="text-2xl font-bold">
                  {new Date(group.createdAt).toLocaleDateString()}
                </div>
                <div className="text-sm text-muted-foreground">Created</div>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold font-mono">{group.inviteCode}</div>
                <div className="text-sm text-muted-foreground mb-2">Invite Code</div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyInviteCode}
                  className="w-full"
                >
                  {copied ? (
                    <>
                      <CheckIcon className="w-4 h-4 mr-1" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <CopyIcon className="w-4 h-4 mr-1" />
                      Copy Code
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Overview and Members */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <TrophyIcon className="w-4 h-4" />
              Overview & Rankings
            </TabsTrigger>
            <TabsTrigger value="members" className="flex items-center gap-2">
              <UsersIcon className="w-4 h-4" />
              Members ({group.members.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <GroupOverview groupId={groupId} groupName={group?.name} />
          </TabsContent>

          <TabsContent value="members" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UsersIcon className="w-5 h-5" />
                  Group Members ({group.members.length})
                </CardTitle>
                <CardDescription>
                  All members of this group and their player rankings.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {group.members.length === 0 ? (
                  <div className="text-center py-8">
                    <UserIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Members Yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Share the invite code to add members to this group.
                    </p>
                    <Button variant="outline" onClick={copyInviteCode}>
                      Copy Invite Code
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {group.members.map((member) => (
                      <div
                        key={member._id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={member.avatarUrl} alt={member.name} />
                            <AvatarFallback>
                              {member.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{member.name}</h4>
                              {member.role === "admin" && (
                                <Badge variant="secondary" className="text-xs">
                                  <CrownIcon className="w-3 h-3 mr-1" />
                                  Admin
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Joined {new Date(member.joinedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="flex flex-col items-end gap-1">
                              {member.eloRating && (
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-lg">{member.eloRating}</span>
                                  {member.tier && (
                                    <Badge variant="secondary" className="text-xs">
                                      {member.tier}
                                    </Badge>
                                  )}
                                </div>
                              )}
                              <Badge variant="outline">{member.ranking}</Badge>
                              <div className="text-xs text-muted-foreground">
                                {member.totalMatches > 0
                                  ? `${member.wins}W/${member.losses}L (${Math.round((member.wins / member.totalMatches) * 100)}%)`
                                  : "No matches yet"
                                }
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}