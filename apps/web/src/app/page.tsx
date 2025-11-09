"use client";

import { useUser } from "@clerk/nextjs";
import { SignInForm } from "@/components/sign-in-form";
import { AuthButton } from "@/components/auth-button";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  const { isSignedIn, user } = useUser();

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-col items-center space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tighter">Badminton</h1>
          <p className="text-muted-foreground max-w-md">
            Manage your badminton groups, sessions, and matches with ease
          </p>
        </div>

        {!isSignedIn ? (
          <SignInForm />
        ) : (
          <div className="w-full max-w-2xl space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Welcome back, {user?.firstName || user?.username || 'Player'}!</CardTitle>
                    <CardDescription>
                      Ready to manage your badminton activities?
                    </CardDescription>
                  </div>
                  <AuthButton />
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Link href="/groups">
                    <Card className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardHeader>
                        <CardTitle className="text-lg">Groups</CardTitle>
                        <CardDescription>
                          Create or join badminton groups
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Button className="w-full" variant="outline">
                          Manage Groups
                        </Button>
                      </CardContent>
                    </Card>
                  </Link>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Sessions</CardTitle>
                      <CardDescription>
                        Create and join playing sessions
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button className="w-full" variant="outline">
                        View Sessions
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Player Rankings</CardTitle>
                      <CardDescription>
                        Track your progress and ranking
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button className="w-full" variant="outline">
                        View Rankings
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Matches</CardTitle>
                      <CardDescription>
                        Track match results and scores
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button className="w-full" variant="outline">
                        Match History
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Player Classification</CardTitle>
                <CardDescription>
                  Our ranking system helps balance teams and matches
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    "Fairly Good",
                    "Average +",
                    "Average",
                    "Below Average",
                    "Weak",
                    "New Player"
                  ].map((rank) => (
                    <div
                      key={rank}
                      className="text-center p-3 border rounded-lg"
                    >
                      <div className="font-medium text-sm">{rank}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
