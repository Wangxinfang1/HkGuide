import type { BuddyPost, UserProfile } from "../types";

const profileKey = "hkguide.profile";
const buddyKey = "hkguide.buddy-posts";
const savedKey = "hkguide.saved-places";

export const defaultProfile: UserProfile = {
  budget: "$$",
  preferredAreas: ["HKU / Pok Fu Lam", "Kennedy Town", "Central"],
  interests: ["cheap", "discount", "local"],
  pace: "normal",
};

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(profileKey);
    return raw ? { ...defaultProfile, ...JSON.parse(raw) } : defaultProfile;
  } catch {
    return defaultProfile;
  }
}

export function saveProfile(profile: UserProfile) {
  localStorage.setItem(profileKey, JSON.stringify(profile));
}

export function loadBuddyPosts(): BuddyPost[] {
  try {
    const raw = localStorage.getItem(buddyKey);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveBuddyPosts(posts: BuddyPost[]) {
  localStorage.setItem(buddyKey, JSON.stringify(posts));
}

export function loadSavedPlaces(): string[] {
  try {
    const raw = localStorage.getItem(savedKey);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveSavedPlaces(ids: string[]) {
  localStorage.setItem(savedKey, JSON.stringify(ids));
}

