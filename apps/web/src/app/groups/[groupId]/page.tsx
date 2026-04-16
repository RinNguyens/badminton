"use client";

import { useParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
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
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import Link from "next/link";
import { useState } from "react";

export default function GroupDetailsPage() {
  const { isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const groupId = params.groupId as Id<"groups">;

  const group = useQuery(api.groups.getGroupDetails, { groupId });
  const loading = group === undefined;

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
          <div className="h-64 bg-gray-200 rounded"></div>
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
            <Button onClick={() => router.back()}>
              <ArrowLeftIcon className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tighter">{group.name}</h1>
            <p className="text-muted-foreground">
              {group.memberCount} members • Created {new Date(group.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={copyInviteCode}>
            {copied ? (
              <>
                <CheckIcon className="w-4 h-4 mr-2" />
                Copied!
              </>
            ) : (
              <>
                <CopyIcon className="w-4 h-4 mr-2" />
                Invite Code
              </>
            )}
          </Button>
          {group.membershipRole === "admin" && (
            <CreateSessionModal
              groupId={group._id}
              groupName={group.name}
              trigger={
                <Button>
                  <CalendarDaysIcon className="w-4 h-4 mr-2" />
                  Create Session
                </Button>
              }
            />
          )}
        </div>
      </div>

      {/* Invite Code Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserIcon className="w-5 h-5" />
            Group Invite Code
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Share this code with others to let them join the group
              </p>
              <div className="flex items-center gap-2">
                <code className="bg-muted px-3 py-2 rounded font-mono text-lg">
                  {group.inviteCode}
                </code>
                <Button variant="outline" size="sm" onClick={copyInviteCode}>
                  {copied ? (
                    <>
                      <CheckIcon className="w-4 h-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <CopyIcon className="w-4 h-4 mr-2" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>
            <div className="text-right">
              <Link href="/groups/join">
                <Button variant="outline">
                  <UsersIcon className="w-4 h-4 mr-2" />
                  Join Another Group
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <GroupOverview groupId={groupId} />
        </TabsContent>

        <TabsContent value="sessions">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Sessions</CardTitle>
                <Link href={`/groups/${groupId}/sessions`}>
                  <Button variant="outline">
                    View All Sessions
                    <ArrowLeftIcon className="w-4 h-4 ml-2 rotate-180" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                View and manage all sessions for this group.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="members">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UsersIcon className="w-5 h-5" />
                Group Members ({group.memberCount})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Member list and roles will be available here.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SettingsIcon className="w-5 h-5" />
                Group Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {group.membershipRole === "admin" ? (
                <p className="text-muted-foreground">
                  Admin settings will be available here.
                </p>
              ) : (
                <p className="text-muted-foreground">
                  Only group admins can modify group settings.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}