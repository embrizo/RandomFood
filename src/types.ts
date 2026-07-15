export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  dietFilters: string[]; // ['vegan', 'halal', etc]
  createdAt: any; // Firestore Timestamp
  isBanned?: boolean;
  role?: string;
}

export type FoodCategory = "meal" | "restaurant";

export interface CustomFoodItem {
  id: string;
  userId: string;
  name: string;
  category: FoodCategory;
  dietTags: string[]; // ['vegan', 'gluten-free', etc]
  notes: string;
  createdAt: any;
}

export interface FavoriteItem {
  id: string;
  userId: string;
  itemName: string;
  type: FoodCategory;
  details?: {
    cuisine?: string;
    rating?: number;
    address?: string;
    displayDistance?: string;
    description?: string;
  };
  savedAt: any;
}

export interface HistoryEntry {
  id: string;
  userId: string;
  itemName: string;
  type: FoodCategory;
  pickedAt: any;
}

export interface GroundedRestaurant {
  name: string;
  cuisine: string;
  rating: number;
  distance: number; // in km
  address: string;
  description: string;
}

export type AppTab = "home" | "custom-list" | "favorites" | "history" | "settings" | "admin";
export type ActiveMode = "meal" | "restaurant";
