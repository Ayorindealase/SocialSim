"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect } from "react";

export function useConvexUser() {
  const { user, isLoaded } = useUser();

  const convexUser = useQuery(
    api.users.getByClerkId,
    isLoaded && user ? { clerkId: user.id } : "skip"
  );

  const getOrCreate = useMutation(api.users.getOrCreate);

  // Auto-create the Convex user record if it doesn't exist yet.
  // This handles the case where the Clerk webhook hasn't fired
  // (local dev, missing webhook secret, first login).
  useEffect(() => {
    if (!isLoaded || !user) return;       // Clerk not ready
    if (convexUser === undefined) return;  // Convex query still loading
    if (convexUser !== null) return;       // Record already exists

    // convexUser === null → record missing, create it now
    getOrCreate({
      clerkId: user.id,
      email: user.primaryEmailAddress?.emailAddress ?? "",
      name:
        user.fullName ??
        user.primaryEmailAddress?.emailAddress ??
        "User",
    }).catch(console.error);
  }, [isLoaded, user, convexUser, getOrCreate]);

  return {
    convexUser: convexUser ?? null,
    // Show loading while Clerk is initialising or the query hasn't resolved yet
    loading: !isLoaded || convexUser === undefined,
    clerkUser: user,
  };
}
