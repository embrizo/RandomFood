import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  collection,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import {
  UserProfile,
  CustomFoodItem,
  FavoriteItem,
  HistoryEntry,
} from "../types";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth();
export const googleProvider = new GoogleAuthProvider();

// Error logger requirements
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error Detailed info: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// 1. User Profile Operations
export async function getOrCreateUserProfile(
  uid: string,
  email: string,
  name: string,
  avatar: string
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const userDocRef = doc(db, "users", uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    } else {
      const newUser: UserProfile = {
        uid,
        name,
        email,
        avatar,
        dietFilters: [],
        createdAt: new Date(),
      };
      await setDoc(userDocRef, newUser);
      return newUser;
    }
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserDietFilters(
  uid: string,
  filters: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const userDocRef = doc(db, "users", uid);
    await setDoc(userDocRef, { dietFilters: filters }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// 2. Custom Food Items
export async function fetchCustomFoodItems(
  userId: string
): Promise<CustomFoodItem[]> {
  const path = `users/${userId}/customFoodItems`;
  try {
    const colRef = collection(db, "users", userId, "customFoodItems");
    const q = query(colRef, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CustomFoodItem);
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addCustomFoodItem(
  userId: string,
  item: Omit<CustomFoodItem, "userId" | "createdAt">
): Promise<CustomFoodItem> {
  const path = `users/${userId}/customFoodItems/${item.id}`;
  try {
    const docRef = doc(db, "users", userId, "customFoodItems", item.id);
    const fullItem: CustomFoodItem = {
      ...item,
      userId,
      createdAt: new Date().toISOString(),
    };
    await setDoc(docRef, fullItem);
    return fullItem;
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomFoodItem(
  userId: string,
  itemId: string
): Promise<void> {
  const path = `users/${userId}/customFoodItems/${itemId}`;
  try {
    const docRef = doc(db, "users", userId, "customFoodItems", itemId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 3. Favorites
export async function fetchFavorites(userId: string): Promise<FavoriteItem[]> {
  const path = `users/${userId}/favorites`;
  try {
    const colRef = collection(db, "users", userId, "favorites");
    const q = query(colRef, orderBy("savedAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FavoriteItem);
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addFavorite(
  userId: string,
  itemName: string,
  type: "meal" | "restaurant",
  details?: any
): Promise<FavoriteItem> {
  const fId = `${type}_${encodeURIComponent(itemName).replace(/%/g, "_")}`;
  const path = `users/${userId}/favorites/${fId}`;
  try {
    const docRef = doc(db, "users", userId, "favorites", fId);
    const newFavorite: FavoriteItem = {
      id: fId,
      userId,
      itemName,
      type,
      details,
      savedAt: new Date().toISOString(),
    };
    await setDoc(docRef, newFavorite);
    return newFavorite;
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFavorite(
  userId: string,
  favId: string
): Promise<void> {
  const path = `users/${userId}/favorites/${favId}`;
  try {
    const docRef = doc(db, "users", userId, "favorites", favId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 4. History Log
export async function fetchHistory(
  userId: string,
  days: number = 30
): Promise<HistoryEntry[]> {
  const path = `users/${userId}/history`;
  try {
    const colRef = collection(db, "users", userId, "history");
    const q = query(colRef, orderBy("pickedAt", "desc"), limit(100));
    const snap = await getDocs(q);
    const entries = snap.docs.map((d) => d.data() as HistoryEntry);
    
    // Client-side prune to requested days
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    return entries.filter(
      (e) => new Date(e.pickedAt) >= cutoffDate
    );
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addHistoryEntry(
  userId: string,
  itemName: string,
  type: "meal" | "restaurant"
): Promise<HistoryEntry> {
  const hId = `hist_${Date.now()}`;
  const path = `users/${userId}/history/${hId}`;
  try {
    const docRef = doc(db, "users", userId, "history", hId);
    const newEntry: HistoryEntry = {
      id: hId,
      userId,
      itemName,
      type,
      pickedAt: new Date().toISOString(),
    };
    await setDoc(docRef, newEntry);
    return newEntry;
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearAllHistory(userId: string): Promise<void> {
  const path = `users/${userId}/history`;
  try {
    const colRef = collection(db, "users", userId, "history");
    const snap = await getDocs(colRef);
    const batchPromises = snap.docs.map((d) => deleteDoc(d.ref));
    await Promise.all(batchPromises);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 5. Admin and Moderation Operations
export async function fetchAllUsers(): Promise<UserProfile[]> {
  const path = "users";
  try {
    const colRef = collection(db, "users");
    const snap = await getDocs(colRef);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setUserBanStatus(uid: string, isBanned: boolean): Promise<void> {
  const path = `users/${uid}`;
  try {
    const userDocRef = doc(db, "users", uid);
    await setDoc(userDocRef, { isBanned }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserSubcollectionCounts(userId: string): Promise<{
  foodItemsCount: number;
  favoritesCount: number;
  historyCount: number;
}> {
  try {
    const customFoodSnap = await getDocs(collection(db, "users", userId, "customFoodItems"));
    const favoritesSnap = await getDocs(collection(db, "users", userId, "favorites"));
    const historySnap = await getDocs(collection(db, "users", userId, "history"));
    return {
      foodItemsCount: customFoodSnap.size,
      favoritesCount: favoritesSnap.size,
      historyCount: historySnap.size,
    };
  } catch (error) {
    console.error(`Failed to fetch subcollection counts for ${userId}:`, error);
    return { foodItemsCount: 0, favoritesCount: 0, historyCount: 0 };
  }
}

// Google Pop-up Authenticate standard
export async function loginWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Popup Authentication failed:", error);
    throw error;
  }
}

export async function logoutUser() {
  await signOut(auth);
}
