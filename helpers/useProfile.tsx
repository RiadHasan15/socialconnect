"use client";

import { useQuery } from "@tanstack/react-query";
import { getProfile, Profile } from "./profileApi";

/**
 * React Query hook for fetching a user profile by username.
 */
export const useProfile = (username: string | undefined) => {
  return useQuery({
    queryKey: ["profile", username],
    queryFn: () => {
      if (!username) {
        throw new Error("Username is required");
      }
      return getProfile(username);
    },
    enabled: !!username,
    staleTime: 5 * 60 * 1000, // 5 minutes
    placeholderData: (previousData) => previousData,
  });
};