"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeIcon, DatabaseIcon, PlusIcon } from "lucide-react";

export function SessionDebug({ sessionId }: { sessionId: string }) {
  const [isCreating, setIsCreating] = useState(false);

  // Get session by name lookup
  const sessionByName = useQuery(api.sessions.getSessionByName, sessionId ? { sessionName: sessionId } : "skip");

  // Get all sessions for debugging
  const allSessions = useQuery(api.sessions.getAllSessions);

  // Mutation to create test session
  const createTestSession = useMutation(api.sessions.createSimpleTestSession);

  const handleCreateTestSession = async () => {
    setIsCreating(true);
    try {
      console.log("Creating test session with:", { sessionName: sessionId });
      const result = await createTestSession({
        sessionName: sessionId,
      });
      console.log("Session creation result:", result);
      alert(`Test session "${sessionId}" created successfully! ID: ${result}`);
    } catch (error: any) {
      console.error("Session creation error:", error);
      alert(`Error creating test session: ${error.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card className="mb-4 border-yellow-200 bg-yellow-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-yellow-800">
          <CodeIcon className="w-5 h-5" />
          Session Debug Information
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-yellow-800 mb-2">Session Lookup Results:</h4>
            <div className="bg-white p-3 rounded border text-sm font-mono">
              <div><strong>Original sessionId:</strong> {sessionId}</div>
              <div><strong>Session found by name:</strong> {sessionByName ? `YES (${sessionByName._id})` : "NO"}</div>
              <div><strong>All sessions in DB:</strong> {allSessions?.length || 0} total</div>
            </div>
          </div>

          {!sessionByName && (
            <div>
              <h4 className="font-semibold text-yellow-800 mb-2">Create Test Session:</h4>
              <Button
                onClick={handleCreateTestSession}
                disabled={isCreating}
                className="bg-yellow-600 hover:bg-yellow-700"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                {isCreating ? "Creating..." : `Create "${sessionId}" session`}
              </Button>
            </div>
          )}

          {allSessions && allSessions.length > 0 && (
            <div>
              <h4 className="font-semibold text-yellow-800 mb-2">All Sessions in Database:</h4>
              <div className="bg-white p-3 rounded border text-sm max-h-40 overflow-y-auto">
                {allSessions.map((session) => (
                  <div key={session._id} className="py-1 border-b last:border-b-0">
                    <div><strong>Name:</strong> {session.name}</div>
                    <div><strong>ID:</strong> {session._id}</div>
                    <div><strong>Status:</strong> {session.status}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}