import { UserPlan } from "./UserPlanUtils";

/**
 * Defines the shape of a user's public profile data.
 * This is based on the structure in `users.json`.
 */
export type Profile = {
  id: number;
  username: string;
  displayName: string;
  location: string;
  bio: string;
  plan: UserPlan;
  socialLinks: {
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
  };
  avatarUrl: string;
  bannerUrl: string;
  pronouns?: string;
  interests?: string[];
  joinedDate: string; // ISO 8601 string
  lastSeen?: string; // ISO 8601 string
  // Creator subscription fields
  isCreator?: boolean;
  monthlySubscriptionPrice?: number; // Monthly subscription price if this user is a creator
};

/**
 * Fetches a user's public profile from the backend.
 * In a real application, this would hit a live API endpoint.
 * For now, it simulates a fetch from a placeholder endpoint.
 *
 * @param username The username of the profile to fetch.
 * @returns A promise that resolves to the user's profile data.
 * @throws An error if the profile is not found or if there's a network issue.
 */
export const getProfile = async (username: string): Promise<Profile> => {
  // In a real Combini app, this would be an endpoint call, e.g., /_api/profile/get
  // For this example, we'll simulate the fetch.
  // The actual endpoint would handle fetching from users.json.
  const endpointUrl = `/_api/profile/get?username=${encodeURIComponent(username)}`;
  console.log(`Fetching profile for ${username} from ${endpointUrl}`);

  try {
    // This is a placeholder for the actual fetch call.
    // Since we can't implement the endpoint itself, we'll simulate the data
    // that the endpoint would return based on the project's dummy data.
    // This allows the frontend hooks to be built correctly.
    
    const mockProfiles: Record<string, Profile> = {
      "creatorqueen": {
        id: 1,
        username: "creatorqueen",
        displayName: "Creator Queen",
        location: "Los Angeles, CA",
        bio: "Artist | Dreamer | Hustler",
        plan: "elite",
        socialLinks: {
          instagram: "https://instagram.com/creatorqueen",
          tiktok: "https://tiktok.com/@creatorqueen",
          youtube: "https://youtube.com/@creatorqueen",
        },
        avatarUrl: "/avatars/queen.jpg",
        bannerUrl: "/banners/queen-banner.jpg",
        pronouns: "She/Her",
        interests: ["Art", "Music", "Travel"],
        joinedDate: "2024-01-15T10:00:00Z",
        lastSeen: "2025-07-23T12:00:00Z",
        isCreator: true,
        monthlySubscriptionPrice: 19.99,
      },
      "artisticmind": {
        id: 2,
        username: "artisticmind",
        displayName: "Artistic Mind",
        location: "New York, NY",
        bio: "Digital artist creating worlds through pixels and imagination ✨",
        plan: "pro",
        socialLinks: {
          instagram: "https://instagram.com/artisticmind",
          twitter: "https://twitter.com/artisticmind",
        },
        avatarUrl: "/avatars/artistic.jpg",
        bannerUrl: "/banners/artistic-banner.jpg",
        pronouns: "They/Them",
        interests: ["Digital Art", "Animation", "Gaming", "NFTs"],
        joinedDate: "2024-02-10T14:30:00Z",
        lastSeen: "2025-07-22T18:45:00Z",
        isCreator: true,
        monthlySubscriptionPrice: 14.99,
      },
      "travelguru": {
        id: 3,
        username: "travelguru",
        displayName: "Travel Guru",
        location: "Nomadic",
        bio: "🌍 Exploring the world one city at a time | 📸 Capturing moments | ✈️ 50+ countries visited",
        plan: "pro",
        socialLinks: {
          instagram: "https://instagram.com/travelguru",
          youtube: "https://youtube.com/@travelguru",
          tiktok: "https://tiktok.com/@travelguru",
        },
        avatarUrl: "/avatars/travel.jpg",
        bannerUrl: "/banners/travel-banner.jpg",
        pronouns: "He/Him",
        interests: ["Travel", "Photography", "Food", "Culture", "Adventure"],
        joinedDate: "2024-03-05T09:15:00Z",
        lastSeen: "2025-07-23T08:30:00Z",
        isCreator: true,
        monthlySubscriptionPrice: 12.99,
      },
      "techwhiz": {
        id: 4,
        username: "techwhiz",
        displayName: "Tech Whiz",
        location: "San Francisco, CA",
        bio: "Software engineer by day, tech reviewer by night 💻 Building the future one line of code at a time",
        plan: "free",
        socialLinks: {
          twitter: "https://twitter.com/techwhiz",
          youtube: "https://youtube.com/@techwhiz",
        },
        avatarUrl: "/avatars/tech.jpg",
        bannerUrl: "/banners/tech-banner.jpg",
        interests: ["Technology", "Programming", "Gadgets", "AI", "Startups"],
        joinedDate: "2024-04-20T16:00:00Z",
        lastSeen: "2025-07-21T22:15:00Z",
        isCreator: false,
      },
      "musiclover": {
        id: 5,
        username: "musiclover",
        displayName: "Music Lover",
        location: "Nashville, TN",
        bio: "🎵 Living life in 4/4 time | Producer & songwriter | Indie vibes only",
        plan: "elite",
        socialLinks: {
          instagram: "https://instagram.com/musiclover",
          tiktok: "https://tiktok.com/@musiclover",
          youtube: "https://youtube.com/@musiclover",
          twitter: "https://twitter.com/musiclover",
        },
        avatarUrl: "/avatars/music.jpg",
        bannerUrl: "/banners/music-banner.jpg",
        pronouns: "She/Her",
        interests: ["Music Production", "Indie Rock", "Concerts", "Vinyl Records"],
        joinedDate: "2024-01-30T11:45:00Z",
        lastSeen: "2025-07-23T15:20:00Z",
        isCreator: true,
        monthlySubscriptionPrice: 24.99,
      },
      "foodiefinds": {
        id: 6,
        username: "foodiefinds",
        displayName: "Foodie Finds",
        location: "Tokyo, Japan",
        bio: "Culinary explorer & food photographer 🍜 Discovering hidden gems around the globe",
        plan: "pro",
        socialLinks: {
          instagram: "https://instagram.com/foodiefinds",
          tiktok: "https://tiktok.com/@foodiefinds",
        },
        avatarUrl: "/avatars/foodie.jpg",
        bannerUrl: "/banners/foodie-banner.jpg",
        pronouns: "She/Her",
        interests: ["Food Photography", "Cooking", "Japanese Cuisine", "Street Food"],
        joinedDate: "2024-05-12T13:20:00Z",
        lastSeen: "2025-07-23T07:10:00Z",
        isCreator: true,
        monthlySubscriptionPrice: 9.99,
      },
      "fitnessjourney": {
        id: 7,
        username: "fitnessjourney",
        displayName: "Fitness Journey",
        location: "Miami, FL",
        bio: "Personal trainer & wellness coach 💪 Helping others achieve their fitness goals",
        plan: "free",
        socialLinks: {
          instagram: "https://instagram.com/fitnessjourney",
          youtube: "https://youtube.com/@fitnessjourney",
        },
        avatarUrl: "/avatars/fitness.jpg",
        bannerUrl: "/banners/fitness-banner.jpg",
        pronouns: "He/Him",
        interests: ["Fitness", "Nutrition", "Bodybuilding", "Wellness", "Yoga"],
        joinedDate: "2024-06-01T06:00:00Z",
        lastSeen: "2025-07-22T20:30:00Z",
        isCreator: false,
      },
      "johndoe": {
        id: 8,
        username: "johndoe",
        displayName: "John Doe",
        location: "Chicago, IL",
        bio: "Just a regular guy exploring the world of social media.",
        plan: "pro",
        socialLinks: {
          instagram: "https://instagram.com/johndoe",
          twitter: "https://twitter.com/johndoe",
        },
        avatarUrl: "/avatars/johndoe.jpg",
        bannerUrl: "/banners/johndoe-banner.jpg",
        pronouns: "He/Him",
        interests: ["Blogging", "Photography", "Travel"],
        joinedDate: "2024-07-01T10:00:00Z",
        lastSeen: "2025-07-23T12:00:00Z",
        isCreator: false,
      },
    };

    const mockProfile = mockProfiles[username];
    if (mockProfile) {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 500));
      return mockProfile;
    } else {
      // Simulate a "Not Found" response
      throw new Error("Profile not found");
    }
  } catch (error) {
    console.error(`Failed to fetch profile for ${username}:`, error);
    if (error instanceof Error) {
      throw new Error(`Could not retrieve profile: ${error.message}`);
    }
    throw new Error("An unknown error occurred while fetching the profile.");
  }
};