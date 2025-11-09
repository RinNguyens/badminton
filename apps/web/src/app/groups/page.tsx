"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreateGroupModal } from "@/components/create-group-modal";
import { GroupOverview } from "@/components/group-overview";
import { CreateSessionModal } from "@/components/create-session-modal";
import { UsersIcon, PlusIcon, Share2Icon, TrendingUpIcon, CalendarIcon, CalendarDaysIcon } from "lucide-react";

interface Group {
  _id: string;
  name: string;
  description?: string;
  inviteCode: string;
  memberCount: number;
  createdAt: number;
  membershipRole: "admin" | "member";
  joinedAt: number;
}

export default function GroupsPage() {
  const { isSignedIn, user } = useUser();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSignedIn) {
      fetchGroups();
    }
  }, [isSignedIn]);

  const fetchGroups = async () => {
    try {
      // This will be replaced with actual Convex query
      // const userGroups = await getUserGroups();
      // For now, showing placeholder data
      const mockGroups: Group[] = [
        {
          _id: "mock-group-1",
          name: "Weekend Warriors",
          description: "Competitive weekend badminton for experienced players",
          inviteCode: "WKND123",
          memberCount: 12,
          createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30 days ago
          membershipRole: "admin",
          joinedAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
        },
        {
          _id: "mock-group-2",
          name: "Casual Tuesday Players",
          description: "Relaxed games for all skill levels",
          inviteCode: "CAS456",
          memberCount: 8,
          createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000, // 60 days ago
          membershipRole: "member",
          joinedAt: Date.now() - 45 * 24 * 60 * 60 * 1000,
        },
      ];
      setGroups(mockGroups);
    } catch (error) {
      console.error("Error fetching groups:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGroupCreated = (newGroup: Group) => {
    setGroups(prev => [newGroup, ...prev]);
  };

  if (!isSignedIn) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Sign In Required</CardTitle>
            <CardDescription>
              Please sign in to view and manage your groups.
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
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter">My Groups</h1>
          <p className="text-muted-foreground">
            Manage your badminton groups and memberships
          </p>
        </div>
        <div className="flex gap-2">
            {groups.length > 0 && groups.some(g => g.membershipRole === "admin") && (
              <CreateSessionModal
                groupId={groups.find(g => g.membershipRole === "admin")!._id}
                groupName={groups.find(g => g.membershipRole === "admin")!.name}
                trigger={
                  <Button>
                    <CalendarDaysIcon className="w-4 h-4 mr-2" />
                    Create Session
                  </Button>
                }
              />
            )}
            <Button variant="outline">
                <UsersIcon className="w-4 h-4 mr-2" />
                Join Group
              </Button>
          </div>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-12">
          <UsersIcon className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Groups Yet</h2>
          <p className="text-muted-foreground mb-6">
            Create your first badminton group or join an existing one to get started.
          </p>
          <div className="flex gap-2 justify-center">
            <CreateGroupModal onGroupCreated={handleGroupCreated} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Group Overview - Show for first group */}
          {groups.length > 0 && (
            <GroupOverview groupId={groups[0]._id} />
          )}

          {/* Groups List */}
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">My Groups ({groups.length})</h2>
              <CreateGroupModal onGroupCreated={handleGroupCreated} />
            </div>
            {groups.map((group) => (
            <Card key={group._id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CardTitle className="text-xl">{group.name}</CardTitle>
                      {group.membershipRole === "admin" && (
                        <Badge variant="secondary">Admin</Badge>
                      )}
                    </div>
                    {group.description && (
                      <CardDescription>{group.description}</CardDescription>
                    )}
                  </div>
                  <div className="flex flex-col items-end text-right">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <UsersIcon className="w-4 h-4 mr-1" />
                      {group.memberCount} members
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <CalendarIcon className="w-4 h-4 mr-1" />
                      Joined {new Date(group.joinedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Invite Code</p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-sm bg-muted px-2 py-1 rounded">
                        {group.inviteCode}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigator.clipboard.writeText(group.inviteCode)}
                      >
                        <Share2Icon className="w-3 h-3" />
                      </Button>
                    </div>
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
                    <Button
                      variant="outline"
                      onClick={() => window.location.href = `/groups/${group._id}`}
                    >
                      View Details
                    </Button>
                    <Button
                      onClick={() => window.location.href = `/groups/${group._id}/sessions`}
                    >
                      <CalendarDaysIcon className="w-4 h-4 mr-2" />
                      View Sessions
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}