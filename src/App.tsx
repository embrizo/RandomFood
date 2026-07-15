import React, { useState, useEffect } from "react";
import { 
  onAuthStateChanged, 
  User as FirebaseUser 
} from "firebase/auth";
import { 
  Pizza, 
  ChefHat, 
  Heart, 
  List, 
  History, 
  Settings as SettingsIcon, 
  LogOut, 
  MapPin, 
  RotateCw, 
  Plus, 
  Trash2, 
  Check, 
  Loader2, 
  Sparkles, 
  Compass, 
  Map, 
  ExternalLink,
  ChevronRight,
  UtensilsCrossed,
  Clock,
  Shield,
  Ban,
  UserCheck,
  Search,
  Users
} from "lucide-react";
import { 
  auth, 
  getOrCreateUserProfile, 
  updateUserDietFilters, 
  fetchCustomFoodItems, 
  addCustomFoodItem, 
  deleteCustomFoodItem, 
  fetchFavorites, 
  addFavorite, 
  deleteFavorite, 
  fetchHistory, 
  addHistoryEntry, 
  clearAllHistory, 
  loginWithGoogle, 
  logoutUser,
  fetchAllUsers,
  setUserBanStatus,
  fetchUserSubcollectionCounts
} from "./lib/firebase";
import { 
  UserProfile, 
  CustomFoodItem, 
  FavoriteItem, 
  HistoryEntry, 
  GroundedRestaurant, 
  AppTab, 
  ActiveMode 
} from "./types";
import SpinWheel from "./components/SpinWheel";

const DIET_OPTIONS = [
  { id: "vegan", label: "Vegan" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "halal", label: "Halal" },
  { id: "gluten-free", label: "Gluten-Free" },
  { id: "dairy-free", label: "Dairy-Free" },
  { id: "casual", label: "ง่ายๆ (Casual)" },
  { id: "luxury", label: "ร้านหรู (Luxury)" },
  { id: "date", label: "ออกเดท (Date Night)" }
];

const BUILTIN_MEALS = [
  { name: "Spicy Garlic Shrimp", category: "meal" as const, dietTags: ["gluten-free", "dairy-free", "casual"], notes: "Quick pan-seared garlic shrimp with virgin olive oil." },
  { name: "Avocado Poached Toast", category: "meal" as const, dietTags: ["vegetarian", "dairy-free", "casual" ], notes: "Sourdough toast topped with fresh mashed avocado, cherry tomatoes." },
  { name: "Lentil Vegetable Curry", category: "meal" as const, dietTags: ["vegan", "vegetarian", "gluten-free", "halal", "casual"], notes: "Fragrant turmeric-infused gold curry with sweet potatoes." },
  { name: "Crispy Pan-Seared Salmon", category: "meal" as const, dietTags: ["gluten-free", "dairy-free", "halal", "date"], notes: "Crisp salmon skin on lemon butter asparagus." },
  { name: "Classic Quinoa Buddha Bowl", category: "meal" as const, dietTags: ["vegan", "vegetarian", "gluten-free", "halal", "casual"], notes: "High protein baked quinoa, spiced chickpeas, wild tahini." },
  { name: "Beef Broccoli Stir-fry", category: "meal" as const, dietTags: ["dairy-free", "casual"], notes: "Thinly sliced beef chuck tossed with sesame ginger broccoli." },
  { name: "Woodfired Pizza Margherita", category: "meal" as const, dietTags: ["vegetarian", "casual"], notes: "Sourdough baseline, fresh mozzarella cheese, tomato passata, basil." },
  { name: "Lemon Garlic Grilled Chicken", category: "meal" as const, dietTags: ["gluten-free", "dairy-free", "halal", "casual"], notes: "Juicy chicken breast marinated in wild Greek oregano." },
  { name: "Vegan Black Bean Burrito", category: "meal" as const, dietTags: ["vegan", "vegetarian", "dairy-free", "casual"], notes: "Flour wrap filled with spiced black beans, roasted corn, avocado." },
  { name: "Creamy Basil Pesto Pasta", category: "meal" as const, dietTags: ["vegetarian", "date"], notes: "Penne pasta with pine nut pesto and shredded pecorino." }
];

const BUILTIN_RESTAURANTS = [
  { name: "Green Garden Bistro", cuisine: "Healthy Salad Bar", rating: 4.8, distance: 0.9, address: "55 Organic Dr, NY", description: "Vibrant garden salads, cold press juices, and grain bowls.", dietTags: ["vegan", "vegetarian", "gluten-free", "casual"] },
  { name: "Bella Italia", cuisine: "Italian Osteria", rating: 4.5, distance: 1.4, address: "128 Pasta St, NY", description: "Home-style lasagna, gourmet woodfired pizzas, and garlic bread.", dietTags: ["vegetarian", "date"] },
  { name: "The Taj Palace", cuisine: "Classic Indian Curry", rating: 4.6, distance: 2.1, address: "70 Curry Ave, NY", description: "Spiced saffron biryani, butter chicken, and vegan korma options.", dietTags: ["vegetarian", "halal", "gluten-free", "luxury"] },
  { name: "Golden Lotus Sushi", cuisine: "Japanese Delicacies", rating: 4.7, distance: 1.1, address: "11 Blossom Way, NY", description: "Hand-rolled sushi, tempura prawns, and vegan cucumber rolls.", dietTags: ["gluten-free", "dairy-free", "date", "luxury"] },
  { name: "El Sombrero", cuisine: "Mexican Taqueria", rating: 4.3, distance: 1.8, address: "20 Fiesta Ln, NY", description: "Zesty street tacos, hand-pressed tortillas, and house-made salsa.", dietTags: ["vegetarian", "dairy-free", "gluten-free", "casual"] },
  { name: "Flame & Skewer", cuisine: "Mediterranean Grill", rating: 4.6, distance: 3.2, address: "160 Olive Blvd, NY", description: "Charcoal lamb skewers, hummus with garlic oil, beef shawarma.", dietTags: ["halal", "dairy-free", "gluten-free", "casual"] }
];

// Fallback coordinate mapping
const FALLBACK_LOCATION = { lat: 40.7128, lng: -74.0060, label: "New York, NY" };

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // App Navigation & Selections
  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [activeMode, setActiveMode] = useState<ActiveMode>("meal");
  const [isSpinning, setIsSpinning] = useState(false);

  // Ground State Pools
  const [customFoodList, setCustomFoodList] = useState<CustomFoodItem[]>([]);
  const [favoritesList, setFavoritesList] = useState<FavoriteItem[]>([]);
  const [historyList, setHistoryList] = useState<HistoryEntry[]>([]);
  const [historyDays, setHistoryDays] = useState(30);

  // Geolocation & Places Core
  const [locationStatus, setLocationStatus] = useState<"idle" | "fetching" | "granted" | "denied">("idle");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [placesList, setPlacesList] = useState<GroundedRestaurant[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  
  // Admin and Moderation Space
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [selectedUserStats, setSelectedUserStats] = useState<{
    foodItemsCount: number;
    favoritesCount: number;
    historyCount: number;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [banInProgress, setBanInProgress] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  
  // Custom Filters for Wheels
  const [cuisineFilter, setCuisineFilter] = useState("");
  const [radiusFilter, setRadiusFilter] = useState(5000); // 5km default

  // Custom picker outcome
  const [pickedResult, setPickedResult] = useState<{
    name: string;
    description?: string;
    cuisine?: string;
    rating?: number;
    distance?: string;
    address?: string;
  } | null>(null);

  // Custom Item Forms States
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState<ActiveMode>("meal");
  const [newItemNotes, setNewItemNotes] = useState("");
  const [newItemTags, setNewItemTags] = useState<string[]>([]);

  // Track Auth Changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (fbUser) {
          setCurrentUser(fbUser);
          const profile = await getOrCreateUserProfile(
            fbUser.uid,
            fbUser.email || "",
            fbUser.displayName || "Gourmet Diner",
            fbUser.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150"
          );
          setUserProfile(profile);
          
          // Seed initial user files
          const customItems = await fetchCustomFoodItems(fbUser.uid);
          setCustomFoodList(customItems);

          const favs = await fetchFavorites(fbUser.uid);
          setFavoritesList(favs);

          const hist = await fetchHistory(fbUser.uid, historyDays);
          setHistoryList(hist);
        } else {
          setCurrentUser(null);
          setUserProfile(null);
        }
      } catch (e) {
        console.error("Auth initialization fetch failure:", e);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // Fetch lists whenever custom history window filter shifts (Primitive dependencies)
  const currentUid = currentUser?.uid;
  useEffect(() => {
    if (!currentUid) return;
    fetchHistory(currentUid, historyDays)
      .then(setHistoryList)
      .catch((err) => console.error("History rotation query error: ", err));
  }, [currentUid, historyDays]);

  // Admin Verification & Operations
  const isUserAdmin = userProfile?.role === "admin" || currentUser?.email === "3mbr1z0@gmail.com";

  const loadAllUsers = async () => {
    setUsersLoading(true);
    setAdminError(null);
    try {
      const users = await fetchAllUsers();
      // Ensure the array is sorted by registration date if present, or email
      users.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA; // newest first
      });
      setAllUsers(users);
    } catch (err: any) {
      console.error("Failed to load user list for admin:", err);
      setAdminError(err.message || "Could not retrieve user directory. Check permissions.");
    } finally {
      setUsersLoading(false);
    }
  };

  const handleToggleUserBan = async (user: UserProfile) => {
    if (banInProgress) return;
    if (user.uid === currentUser?.uid) {
      alert("You cannot ban yourself!");
      return;
    }

    setBanInProgress(user.uid);
    const targetBanState = !user.isBanned;
    try {
      await setUserBanStatus(user.uid, targetBanState);
      
      // Update local state isBanned
      setAllUsers(prev => prev.map(u => u.uid === user.uid ? { ...u, isBanned: targetBanState } : u));
      if (selectedUser?.uid === user.uid) {
        setSelectedUser(prev => prev ? { ...prev, isBanned: targetBanState } : null);
      }
    } catch (err: any) {
      alert(`Failed to update ban status: ${err.message || err}`);
    } finally {
      setBanInProgress(null);
    }
  };

  useEffect(() => {
    if (activeTab === "admin" && isUserAdmin) {
      loadAllUsers();
      setSelectedUser(null);
      setSelectedUserStats(null);
    }
  }, [activeTab, isUserAdmin, currentUid]);

  useEffect(() => {
    if (selectedUser) {
      setStatsLoading(true);
      setSelectedUserStats(null);
      fetchUserSubcollectionCounts(selectedUser.uid)
        .then(setSelectedUserStats)
        .catch(err => console.error("Error loading user counts:", err))
        .finally(() => setStatsLoading(false));
    } else {
      setSelectedUserStats(null);
    }
  }, [selectedUser]);

  // Request & Synchronize geolocation coordinates
  const triggerGeolocationDetection = () => {
    if (!navigator.geolocation) {
      setLocationStatus("denied");
      setCoords(FALLBACK_LOCATION);
      return;
    }

    setLocationStatus("fetching");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocationStatus("granted");
      },
      (error) => {
        console.warn("Geolocation permission error, falling back to default.", error);
        setCoords(FALLBACK_LOCATION);
        setLocationStatus("denied");
      },
      { timeout: 7000 }
    );
  };

  // Find Places helper via Server proxy endpoint
  const queryNearbyPlaces = async (targetCuisine: string) => {
    const lats = coords?.lat || FALLBACK_LOCATION.lat;
    const lngs = coords?.lng || FALLBACK_LOCATION.lng;

    setLoadingPlaces(true);
    setPlacesError(null);
    try {
      const res = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: lats,
          lng: lngs,
          cuisine: targetCuisine,
          radius: radiusFilter,
          dietFilters: userProfile?.dietFilters || []
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to parse places suggestions.");
      }

      const data = await res.json();

      // Handle the robust success payload format containing structured fallback items
      if (data && typeof data === "object" && !Array.isArray(data)) {
        if (data.fallback) {
          // Log a clean warn instead of console.error to keep test logs beautiful
          console.warn("[WARN] Server api places returned static backups:", data.errorMessage);
          setPlacesError(data.errorMessage);
        } else {
          setPlacesError(null);
        }
        
        const listToUse = data.restaurants || [];
        setPlacesList(listToUse);
      } else if (Array.isArray(data)) {
        setPlacesList(data);
        setPlacesError(null);
      } else {
        throw new Error("Invalid places payload structure retrieved from proxy.");
      }
    } catch (e: any) {
      console.warn("[WARN] Failed to query grounded server api, invoking offline recovery pipeline:", e.message || e);
      setPlacesError(e.message || "Unstable backend network link.");
      
      // Soft fallbacks to our static backups matching the diet exclusions
      const currentDietFilters = userProfile?.dietFilters || [];
      const fallbackList = BUILTIN_RESTAURANTS.filter((r) => {
        if (currentDietFilters.length === 0) return true;
        // Check if all active diet filters are satisfied by this restaurant's tags
        return currentDietFilters.every((f) => r.dietTags.includes(f));
      }).map((r) => ({
        name: r.name,
        cuisine: r.cuisine,
        rating: r.rating,
        distance: Number((r.distance + (Math.random() * 0.4)).toFixed(1)),
        address: r.address,
        description: r.description,
      }));
      
      setPlacesList(fallbackList.length > 0 ? fallbackList : BUILTIN_RESTAURANTS.slice(0, 4).map(r => ({
        name: r.name,
        cuisine: r.cuisine,
        rating: r.rating,
        distance: r.distance,
        address: r.address,
        description: r.description
      })));
    } finally {
      setLoadingPlaces(false);
    }
  };

  // Effect to query places during initial coordinates grant or active changes
  const coordsLat = coords?.lat;
  const coordsLng = coords?.lng;
  const activeFiltersStr = userProfile?.dietFilters.join(",") || "";
  useEffect(() => {
    if (activeMode === "restaurant") {
      if (!coords) {
        triggerGeolocationDetection();
      } else {
        queryNearbyPlaces(cuisineFilter);
      }
    }
  }, [activeMode, coordsLat, coordsLng, activeFiltersStr, cuisineFilter, radiusFilter]);

  // Calculate compiled list of visible items feeding the active Spin Wheel
  const getWheelDisplayItems = (): string[] => {
    const diet = userProfile?.dietFilters || [];

    if (activeMode === "meal") {
      // Look up custom food items of category 'meal' first
      const hasCustomMeals = customFoodList.filter(i => i.category === "meal");
      
      const pool = hasCustomMeals.length > 0 
        ? hasCustomMeals.map(i => ({ name: i.name, tags: i.dietTags }))
        : BUILTIN_MEALS.map(i => ({ name: i.name, tags: i.dietTags }));

      // Direct filter matches
      const filtered = pool.filter(item => {
        if (diet.length === 0) return true;
        // Verify all user restrictions are in item's tags
        return diet.every(d => item.tags.includes(d));
      });

      return filtered.map(f => f.name);
    } else {
      // Restaurants category pool
      const hasCustomRes = customFoodList.filter(i => i.category === "restaurant");
      
      if (hasCustomRes.length > 0) {
        // Filter active customs by diet tags
        const matchedCustoms = hasCustomRes.filter(item => {
          if (diet.length === 0) return true;
          return diet.every(d => item.dietTags.includes(d));
        });
        return matchedCustoms.map(i => i.name);
      } else {
        // Use active Grounded/Local Places list
        if (placesList.length > 0) {
          return placesList.map(r => r.name);
        } else {
          // Backup local filter list
          const matches = BUILTIN_RESTAURANTS.filter(r => {
            if (diet.length === 0) return true;
            return diet.every(d => r.dietTags.includes(d));
          });
          return matches.map(m => m.name);
        }
      }
    }
  };

  // Spin wheel outcome selection handler
  const handleWheelLanding = async (winnerName: string) => {
    let resultDetails: any = { name: winnerName };

    // Supplement information based on our lists
    if (activeMode === "meal") {
      const customItem = customFoodList.find(c => c.name === winnerName && c.category === "meal");
      const builtinItem = BUILTIN_MEALS.find(b => b.name === winnerName);

      resultDetails.description = customItem?.notes || builtinItem?.notes || "Fragrant taste prepared at home!";
    } else {
      // Check custom restaurant
      const customRes = customFoodList.find(c => c.name === winnerName && c.category === "restaurant");
      const groundedRes = placesList.find(p => p.name === winnerName);
      const builtinRes = BUILTIN_RESTAURANTS.find(r => r.name === winnerName);

      if (groundedRes) {
        resultDetails.cuisine = groundedRes.cuisine;
        resultDetails.rating = groundedRes.rating;
        resultDetails.distance = `${groundedRes.distance} km`;
        resultDetails.address = groundedRes.address;
        resultDetails.description = groundedRes.description;
      } else if (customRes) {
        resultDetails.description = customRes.notes || "Delicious place nearby!";
      } else if (builtinRes) {
        resultDetails.cuisine = builtinRes.cuisine;
        resultDetails.rating = builtinRes.rating;
        resultDetails.distance = `${builtinRes.distance} km`;
        resultDetails.address = builtinRes.address;
        resultDetails.description = builtinRes.description;
      }
    }

    setPickedResult(resultDetails);

    // Save to Firestore History log permanently
    if (currentUser) {
      try {
        const histEntry = await addHistoryEntry(currentUser.uid, winnerName, activeMode);
        setHistoryList(prev => [histEntry, ...prev]);
      } catch (err) {
        console.error("Failed storing picked result inside history ledger:", err);
      }
    }
  };

  // Toggle saving to permanent favorites
  const toggleSaveToFavorites = async (itemName: string) => {
    if (!currentUser) return;

    const favoriteId = `${activeMode}_${encodeURIComponent(itemName).replace(/%/g, "_")}`;
    const alreadySaved = favoritesList.some(f => f.id === favoriteId);

    try {
      if (alreadySaved) {
        await deleteFavorite(currentUser.uid, favoriteId);
        setFavoritesList(prev => prev.filter(f => f.id !== favoriteId));
      } else {
        const added = await addFavorite(currentUser.uid, itemName, activeMode, pickedResult);
        setFavoritesList(prev => [added, ...prev]);
      }
    } catch (e) {
      console.error("Problem updating favorites ledger:", e);
    }
  };

  // Add custom curations to user profile
  const handleAddNewCustomItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newItemName.trim()) return;

    try {
      const generatedId = `item_${Date.now()}`;
      const added = await addCustomFoodItem(currentUser.uid, {
        id: generatedId,
        name: newItemName.trim(),
        category: newItemCategory,
        dietTags: newItemTags,
        notes: newItemNotes.trim()
      });

      setCustomFoodList(prev => [added, ...prev]);
      
      // Clear values
      setNewItemName("");
      setNewItemNotes("");
      setNewItemTags([]);
    } catch (err) {
      console.error("Curated food item insert failed:", err);
    }
  };

  const handleRemoveCustomItem = async (itemId: string) => {
    if (!currentUser) return;
    try {
      await deleteCustomFoodItem(currentUser.uid, itemId);
      setCustomFoodList(prev => prev.filter(i => i.id !== itemId));
    } catch (err) {
      console.error("Curated item drop failure:", err);
    }
  };

  // Update diet toggles
  const handleToggleDietFilter = async (filterId: string) => {
    if (!currentUser || !userProfile) return;

    const currentFilters = [...userProfile.dietFilters];
    const index = currentFilters.indexOf(filterId);
    if (index > -1) {
      currentFilters.splice(index, 1);
    } else {
      currentFilters.push(filterId);
    }

    try {
      await updateUserDietFilters(currentUser.uid, currentFilters);
      setUserProfile({
        ...userProfile,
        dietFilters: currentFilters
      });
    } catch (err) {
      console.error("User profile preferences write error:", err);
    }
  };

  // Clean whole log ledger
  const triggerClearHistory = async () => {
    if (!currentUser || !window.confirm("Are you sure you want to completely erase your past spin results?")) return;
    try {
      await clearAllHistory(currentUser.uid);
      setHistoryList([]);
    } catch (err) {
      console.error("History wiped out fail:", err);
    }
  };

  // Authentication Sign-In trigger
  const handleSignIn = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error("Failed popup auth chain:", err);
    }
  };

  const activeChoices = getWheelDisplayItems();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 font-sans p-6 text-center">
        <Loader2 className="w-12 h-12 text-rose-500 animate-spin mb-4" />
        <h3 className="text-xl font-semibold tracking-wide text-slate-200">Loading Culinary Experience</h3>
        <p className="text-slate-500 mt-2 text-sm font-mono">Connecting Firestore Secure Instance...</p>
      </div>
    );
  }

  // Not Logged In screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 font-sans p-4 relative overflow-hidden">
        {/* Visual floating neon blobs matching Bento theme */}
        <div className="absolute top-1/4 left-1/4 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 translate-y-1/2 w-96 h-96 bg-violet-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-md w-full bg-slate-900/40 border border-slate-800/80 rounded-[2.5rem] p-8 md:p-10 shadow-2xl text-center relative z-10 backdrop-blur-md">
          <div className="inline-flex p-4 rounded-[1.5rem] bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 mb-6">
            <UtensilsCrossed className="w-10 h-10 animate-pulse" />
          </div>

          <h1 className="text-4xl font-extrabold font-display bg-gradient-to-r from-white via-indigo-200 to-slate-400 bg-clip-text text-transparent tracking-tight">วันนี้กินอะไรดี</h1>
          <p className="text-slate-400 font-sans text-sm mt-3 leading-relaxed mb-8">
            Can't decide what to cook or where to eat? Curb your indecision! Spin our interactive wheel to pick random local restaurants or home-cooked meals.
          </p>

          {/* Core Sign-In action */}
          <button
            onClick={handleSignIn}
            className="w-full py-4 px-6 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-500 active:scale-98 transition-all hover:shadow-xl hover:shadow-indigo-600/15 cursor-pointer flex items-center justify-center gap-3 shadow-md border border-indigo-500/30"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#ffffff" stroke="none" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#ffffff" stroke="none" opacity="0.8" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#ffffff" stroke="none" opacity="0.7" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#ffffff" stroke="none" opacity="0.9" />
            </svg>
            Sign in with Google
          </button>

          <div className="mt-8 text-xs font-mono text-slate-500">
            Secure cloud authorization provided by Firebase Auth
          </div>
        </div>
      </div>
    );
  }

  // Account Banned Screen
  if (currentUser && userProfile && userProfile.isBanned === true) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 font-sans p-4 relative overflow-hidden">
        {/* Urgent warning background blobs */}
        <div className="absolute top-1/4 left-1/4 -translate-y-1/2 w-96 h-96 bg-rose-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 translate-y-1/2 w-96 h-96 bg-red-600/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-md w-full bg-slate-900/40 border border-red-500/30 rounded-[2.5rem] p-8 md:p-10 shadow-2xl text-center relative z-10 backdrop-blur-md">
          <div className="inline-flex p-4 rounded-[1.5rem] bg-rose-500/20 text-rose-500 border border-rose-500/30 mb-6">
            <Ban className="w-10 h-10 animate-bounce" />
          </div>

          <h1 className="text-3xl font-extrabold font-display bg-gradient-to-r from-red-100 via-rose-300 to-amber-200 bg-clip-text text-transparent tracking-tight">
            บัญชีของคุณถูกระงับ
          </h1>
          <p className="text-indigo-200 font-semibold text-xs mt-1 uppercase tracking-widest font-mono">
            User Account Suspended
          </p>
          <p className="text-slate-400 font-sans text-sm mt-4 leading-relaxed mb-8">
            ขออภัย ระบบได้ตรวจสอบพบกิจกรรมที่ผิดปกติหรือผู้ดูแลระบบ (Admin) ได้ระงับการใช้งานบัญชีของคุณเนื่องจากละเมิดกฎการใช้งานระบบ
          </p>

          <div className="space-y-3">
            <button
              onClick={async () => {
                if (currentUser) {
                  try {
                    const profile = await getOrCreateUserProfile(
                      currentUser.uid,
                      currentUser.email || "",
                      currentUser.displayName || "Gourmet Diner",
                      currentUser.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150"
                    );
                    setUserProfile(profile);
                  } catch (e) {
                    console.error("Failed to refresh status:", e);
                  }
                }
              }}
              className="w-full py-4 px-6 rounded-2xl font-bold text-slate-100 bg-slate-800 hover:bg-slate-750 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md border border-slate-700/50"
            >
              🔄 ตรวจสอบสถานะใหม่ (Check Status)
            </button>

            <button
              onClick={logoutUser}
              className="w-full py-3 px-6 rounded-2xl font-bold text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 border border-slate-800"
            >
              <LogOut className="w-4 h-4" />
              ออกจากระบบ (Sign Out)
            </button>
          </div>

          <div className="mt-8 text-[11px] font-mono text-slate-500">
            Secure cloud protection system running. UID: {currentUser.uid.slice(0, 8)}...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col pb-24 md:pb-6">
      
      {/* Dynamic Header */}
      <header className="py-6 px-6 relative z-10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6">
          
          {/* Logo / Title / Subtitle branding */}
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
                <UtensilsCrossed className="w-4 h-4" />
              </div>
              <h1 className="text-xl font-bold text-white tracking-tight">วันนี้กินอะไรดี</h1>
            </div>
            <p className="text-slate-500 text-xs font-mono uppercase tracking-[0.2em]">Decision Engine 01-A</p>
          </div>

          {/* User Profile Summary & Clock Details matching the Bento mockup */}
          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <p className="text-2xl font-light text-white leading-none">
                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).replace(/\s?[AP]M/i, "")}
                <span className="text-slate-600 font-mono text-xs ml-1">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).slice(-2)}
                </span>
              </p>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                {new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
              </p>
            </div>

            <div className="flex items-center gap-3 bg-slate-900/60 border border-slate-800/80 p-2.5 rounded-2xl">
              <img 
                src={userProfile?.avatar || currentUser.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150"} 
                alt="user avatar" 
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-xl border border-slate-800 object-cover"
              />
              <div className="hidden md:block max-w-[124px] overflow-hidden text-left pr-2">
                <span className="text-xs font-bold text-slate-300 block truncate">{userProfile?.name || currentUser.displayName}</span>
                <span className="text-[9px] text-indigo-400 font-mono block">Diner Profile</span>
              </div>
              <button
                onClick={logoutUser}
                title="Sign Out"
                className="p-2 rounded-xl text-slate-400 hover:text-white bg-slate-950/40 hover:bg-slate-800 border border-slate-800/60 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* Main Body Grid */}
      <main className="max-w-6xl w-full mx-auto px-4 py-4 flex-1">
        {activeTab === "home" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left side parameters controller */}
            <div className="lg:col-span-4 bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden">
              <h2 className="text-base font-bold text-white tracking-wide flex items-center gap-2 mb-4">
                <Compass className="w-4 h-4 text-indigo-400" />
                Picker Dashboard
              </h2>

              {/* Mode Toggle Switch */}
              <div className="mb-6">
                <label className="text-xs font-mono text-slate-500 block mb-2 uppercase tracking-[0.15em]">Mode Selection</label>
                <div className="grid grid-cols-2 p-1.5 bg-slate-950/60 border border-slate-800/80 rounded-2xl">
                  <button
                    onClick={() => {
                      setActiveMode("meal");
                      setPickedResult(null);
                    }}
                    className={`py-3 px-3 rounded-xl font-bold text-xs tracking-tight transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      activeMode === "meal" 
                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-950/40"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <ChefHat className="w-3.5 h-3.5" />
                    Meal at Home
                  </button>
                  <button
                    onClick={() => {
                      setActiveMode("restaurant");
                      setPickedResult(null);
                    }}
                    className={`py-3 px-3 rounded-xl font-bold text-xs tracking-tight transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      activeMode === "restaurant" 
                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-950/40"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Pizza className="w-3.5 h-3.5" />
                    Restaurant
                  </button>
                </div>
              </div>

              {/* Restrictive filters based on active mode */}
              {activeMode === "restaurant" && (
                <div className="space-y-4 border-t border-slate-800/60 pt-4">
                  <div>
                    <label className="text-xs font-mono text-slate-500 flex items-center justify-between mb-2 uppercase tracking-[0.1em]">
                      <span>Location Geosearch</span>
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${coords ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-500"}`}>
                        {locationStatus === "granted" ? "GPS Active" : "Default Mode"}
                      </span>
                    </label>
                    
                    <button
                      onClick={triggerGeolocationDetection}
                      className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/40 hover:bg-slate-950 text-slate-400 hover:text-white text-xs border border-slate-800/80 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-indigo-400" />
                        <span className="font-semibold text-slate-300">
                          {coords ? `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}` : "Detect Coordinates"}
                        </span>
                      </div>
                      <RotateCw className={`w-3.5 h-3.5 ${locationStatus === "fetching" ? "animate-spin" : ""}`} />
                    </button>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-slate-500 block mb-2 uppercase tracking-[0.1em]">Cuisine Targeting</label>
                    <div className="flex bg-slate-950/40 border border-slate-800/80 rounded-xl px-3 py-1 items-center gap-2">
                      <Compass className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                      <input 
                        type="text"
                        value={cuisineFilter}
                        onChange={(e) => setCuisineFilter(e.target.value)}
                        placeholder="Sushi, Burger, Indian..."
                        className="bg-transparent border-none text-slate-200 text-sm focus:outline-none w-full py-1.5 placeholder-slate-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-mono text-slate-500 flex justify-between mb-2 uppercase tracking-[0.1em]">
                      <span>Search Distance limit</span>
                      <span className="font-mono text-indigo-400 font-bold">{radiusFilter / 1000} km</span>
                    </label>
                    <input 
                      type="range"
                      min={1000}
                      max={15000}
                      step={1000}
                      value={radiusFilter}
                      onChange={(e) => setRadiusFilter(Number(e.target.value))}
                      className="w-full accent-indigo-500 bg-slate-950 h-1.5 rounded-lg border-none"
                    />
                  </div>

                  {loadingPlaces && (
                    <div className="flex items-center gap-2 p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl text-xs">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gemini reading live local options...</span>
                    </div>
                  )}

                  {!loadingPlaces && placesError && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl text-[11px] leading-relaxed">
                      <div className="font-semibold mb-1 flex items-center gap-1.5 text-amber-300">
                        <span>⚠️ live search offline</span>
                      </div>
                      <p className="text-slate-400 text-[10px]">
                        {placesError.includes("quota") || placesError.includes("exhausted") || placesError.includes("429")
                          ? "The free-tier API quota for Gemini Search Grounding has been exceeded for today. Showing high-quality static local restaurant backups matching your filters."
                          : placesError}
                      </p>
                    </div>
                  )}

                  {!loadingPlaces && placesList.length > 0 && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-[11px] font-mono">
                      ✅ Loaded {placesList.length} local restaurants near you!
                    </div>
                  )}
                </div>
              )}

              {/* General Active Diet Flags Checklist */}
              <div className="mt-6 border-t border-slate-800/60 pt-4">
                <label className="text-xs font-mono text-slate-500 block mb-2 uppercase tracking-[0.15em]">ตัวกรองร้านและอาหาร (Exclusions & Styles)</label>
                <div className="flex flex-wrap gap-2">
                  {DIET_OPTIONS.map(opt => {
                    const isSelected = userProfile?.dietFilters.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleToggleDietFilter(opt.id)}
                        className={`text-[10px] px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer ${
                          isSelected 
                            ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 font-semibold"
                            : "bg-slate-950/40 text-slate-400 border-slate-800/80 hover:border-slate-700 hover:text-white"
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Central layout holding Selector wheel */}
            <div className="lg:col-span-8 flex flex-col items-center justify-center space-y-6">
              
              <div className="w-full flex justify-center py-8 bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2rem] p-6 shadow-2xl relative">
                <SpinWheel 
                  items={activeChoices}
                  onSpinEnd={handleWheelLanding}
                  isSpinning={isSpinning}
                  setIsSpinning={setIsSpinning}
                />
              </div>              {/* Reveal Selected Destination details */}
              {pickedResult && (
                <div className="w-full bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-6 md:p-8 rounded-[2rem] shadow-2xl flex flex-col md:flex-row items-start justify-between gap-6 relative overflow-hidden animate-fade-in">
                  {/* Design accent */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

                  <div className="space-y-3 flex-1 relative z-10">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-500/10 text-indigo-400 font-semibold border border-indigo-500/20">
                        {activeMode === "meal" ? "Home Meal Pick" : "Restaurant Pick"}
                      </span>
                      {pickedResult.cuisine && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {pickedResult.cuisine}
                        </span>
                      )}
                      {pickedResult.rating && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-950 text-yellow-400 flex items-center gap-1">
                          ⭐ {pickedResult.rating}
                        </span>
                      )}
                      {pickedResult.distance && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-450 bg-slate-950 flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-indigo-400 inline" /> {pickedResult.distance}
                        </span>
                      )}
                    </div>

                    <h3 className="text-2xl font-extrabold font-display text-white">{pickedResult.name}</h3>
                    {pickedResult.address && (
                      <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                        <Map className="w-3.5 h-3.5 text-slate-500 inline" />
                        {pickedResult.address}
                      </p>
                    )}
                    <p className="text-sm text-slate-300 leading-relaxed italic pr-2">"{pickedResult.description}"</p>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex flex-row md:flex-col gap-2 w-full md:w-auto relative z-10">
                    {/* Favorite heart */}
                    <button
                      onClick={() => toggleSaveToFavorites(pickedResult.name)}
                      className={`flex-1 md:flex-none py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        favoritesList.some(f => f.itemName === pickedResult.name)
                          ? "bg-rose-500 text-white border-rose-600 shadow-md"
                          : "bg-slate-950/60 text-slate-350 border-slate-805 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-current" />
                      {favoritesList.some(f => f.itemName === pickedResult.name) ? "Saved" : "Save Favorite"}
                    </button>

                    {/* Google Maps search direction button */}
                    {activeMode === "restaurant" && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${pickedResult.name} ${pickedResult.address || ""}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 md:flex-none py-2.5 px-4 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-slate-805 text-slate-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors text-center"
                      >
                        <ExternalLink className="w-4 h-4 text-indigo-400" />
                        Directions
                      </a>
                    )}
                  </div>

                </div>
              )}

            </div>

          </div>
        )}

        {/* Curator Custom Food Lists Curating Panel */}
        {activeTab === "custom-list" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            
            {/* Adding panel form */}
            <form onSubmit={handleAddNewCustomItem} className="md:col-span-5 bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2rem] p-6 md:p-8 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-white tracking-wide flex items-center gap-2 border-b border-slate-800/60 pb-3">
                <Plus className="w-4 h-4 text-indigo-400" />
                Add Curated Option
              </h3>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-500 uppercase tracking-wider block">Item / Place Title</label>
                <input 
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="e.g. Grandma's Lasagna, Sushi House"
                  className="w-full bg-slate-950/60 border border-slate-800/80 focus:border-indigo-500/50 rounded-xl px-4 py-3 text-sm text-slate-200 outline-none transition-all placeholder:text-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-500 uppercase tracking-wider block">Category Segment</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setNewItemCategory("meal")}
                    className={`py-2 px-3 border rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      newItemCategory === "meal"
                        ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 shadow-inner"
                        : "bg-slate-950/60 text-slate-500 border-slate-800/80 hover:border-slate-700"
                    }`}
                  >
                    🍲 Home cooked
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewItemCategory("restaurant")}
                    className={`py-2 px-3 border rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      newItemCategory === "restaurant"
                        ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 shadow-inner"
                        : "bg-slate-950/60 text-slate-500 border-slate-800/80 hover:border-slate-700"
                    }`}
                  >
                    🏪 Restaurant
                  </button>
                </div>
              </div>

              {/* Tag filters */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-500 uppercase tracking-wider block">Suitable Diet Tags</label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {DIET_OPTIONS.map(opt => {
                    const active = newItemTags.includes(opt.id);
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => {
                          if (active) {
                            setNewItemTags(prev => prev.filter(t => t !== opt.id));
                          } else {
                            setNewItemTags(prev => [...prev, opt.id]);
                          }
                        }}
                        className={`text-[9px] uppercase font-bold tracking-wider px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                          active 
                            ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 font-semibold"
                            : "bg-slate-950/60 text-slate-600 border-slate-850 hover:border-slate-800"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-500 uppercase tracking-wider block">Short Description / Notes</label>
                <textarea 
                  value={newItemNotes}
                  onChange={(e) => setNewItemNotes(e.target.value)}
                  placeholder="e.g. Best with thick tomato sauce; 15 mins prep time..."
                  rows={3}
                  className="w-full bg-slate-950/60 border border-slate-800/80 focus:border-indigo-500/50 rounded-xl px-4 py-3 text-sm text-slate-200 outline-none transition-all placeholder:text-slate-700 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-500 hover:shadow-[0_0_15px_rgba(79,70,229,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer shadow-lg shadow-indigo-900/20"
              >
                Add to Food Pool
              </button>
              
            </form>

            {/* List Curated options */}
            <div className="md:col-span-7 bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2rem] p-6 md:p-8 flex flex-col shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
                <h3 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
                  <List className="w-4 h-4 text-indigo-400" />
                  Your Curated Pool
                  <span className="text-xs font-mono text-slate-500">({customFoodList.length} items)</span>
                </h3>
              </div>

              {customFoodList.length === 0 ? (
                <div className="bg-slate-950/30 border border-slate-900 rounded-[1.5rem] p-12 text-center space-y-3">
                  <UtensilsCrossed className="w-10 h-10 text-slate-700 mx-auto" />
                  <p className="text-slate-400 font-bold text-sm">No custom items loaded yet</p>
                  <p className="text-xs text-slate-600">Add custom meals or locations on the left to inject them into the spin outcome pools!</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {customFoodList.map(item => (
                    <div key={item.id} className="bg-slate-800/20 border border-slate-700/30 p-4 rounded-2xl flex items-start justify-between gap-4 hover:border-slate-700/50 transition-all">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            item.category === "meal" ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                          }`}>
                            {item.category === "meal" ? "🍲 Meal" : "🏪 Places"}
                          </span>
                          <h4 className="text-base font-bold text-slate-200 leading-snug">{item.name}</h4>
                        </div>
                        {item.notes && <p className="text-xs text-slate-450 italic">"{item.notes}"</p>}
                        
                        {item.dietTags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {item.dietTags.map(t => (
                              <span key={t} className="text-[9px] uppercase font-mono px-2 py-0.5 rounded bg-slate-950 text-indigo-400 border border-indigo-900/10">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleRemoveCustomItem(item.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/5 transition-colors cursor-pointer"
                        title="Remove curation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* Favorites Highlights view */}
        {activeTab === "favorites" && (
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-indigo-400 fill-current" />
              <h2 className="text-xl font-bold text-slate-100 tracking-tight">Saved Favorites</h2>
              <span className="text-xs font-mono text-slate-500 mb-0.5">({favoritesList.length} items)</span>
            </div>

            {favoritesList.length === 0 ? (
              <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2.5rem] p-16 text-center max-w-xl mx-auto space-y-4 shadow-2xl">
                <Heart className="w-10 h-10 text-slate-800 mx-auto animate-pulse" />
                <p className="text-slate-400 font-bold block">Your favorites board is empty</p>
                <p className="text-xs text-slate-500 leading-relaxed">Spin the wheel on the Home tab and heart winning meals or restaurant recommendations to save them here permanently.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {favoritesList.map(fav => (
                  <div key={fav.id} className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 p-6 rounded-[2rem] flex flex-col justify-between h-full relative group hover:border-slate-700/50 transition-colors shadow-xl">
                    <button
                      onClick={() => deleteFavorite(currentUser.uid, fav.id).then(() => setFavoritesList(prev => prev.filter(f => f.id !== fav.id)))}
                      className="absolute top-5 right-5 p-2 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/5 transition-colors cursor-pointer block"
                      title="Delete Favorite"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          fav.type === "meal" ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}>
                          {fav.type}
                        </span>
                        {fav.details?.cuisine && (
                          <span className="text-[9px] font-mono uppercase bg-slate-950/60 text-[#F59E0B] px-1.5 py-0.5 rounded border border-amber-500/10">
                            {fav.details.cuisine}
                          </span>
                        )}
                        {fav.details?.rating && (
                          <span className="text-[9px] font-bold bg-slate-950/60 text-yellow-400 px-1.5 py-0.5 rounded border border-yellow-500/10">
                            ⭐ {fav.details.rating}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-250 block pr-6 mt-1">{fav.itemName}</h3>
                      {fav.details?.description && (
                        <p className="text-xs text-slate-450 italic leading-relaxed">
                          "{(fav.details.description)}"
                        </p>
                      )}
                      {fav.details?.address && (
                        <p className="text-[10px] text-slate-500 font-medium">
                          📍 {fav.details.address}
                        </p>
                      )}
                    </div>

                    {fav.type === "restaurant" && (
                      <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between">
                        <span className="text-[10px] text-slate-500 font-mono">
                          Saved: {new Date(fav.savedAt).toLocaleDateString()}
                        </span>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${fav.itemName} ${fav.details?.address || ""}`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 transition-colors"
                        >
                          Directions
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* History Log view */}
        {activeTab === "history" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-400" />
                <h2 className="text-xl font-bold text-slate-100 tracking-tight">Wheel Decision History</h2>
              </div>

              {/* Day filter selection */}
              <div className="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800/85 p-1 rounded-xl">
                <button
                  onClick={() => setHistoryDays(7)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-bold font-mono transition-colors cursor-pointer ${
                    historyDays === 7 ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/40" : "text-slate-500 hover:text-white"
                  }`}
                >
                  Past 7 Days
                </button>
                <button
                  onClick={() => setHistoryDays(30)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-bold font-mono transition-colors cursor-pointer ${
                    historyDays === 30 ? "bg-indigo-600 text-white shadow-md shadow-indigo-950/40 font-semibold" : "text-slate-500 hover:text-white"
                  }`}
                >
                  Past 30 Days
                </button>
                <button
                  onClick={triggerClearHistory}
                  className="text-xs px-3 py-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 font-bold transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              </div>

            </div>

            {historyList.length === 0 ? (
              <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2.5rem] p-16 text-center space-y-3 shadow-2xl">
                <Clock className="w-10 h-10 text-slate-800 mx-auto" />
                <p className="text-slate-400 font-bold text-sm">No historical spins logged yet</p>
                <p className="text-xs text-slate-600">Spin outcomes are saved persistently as soon as you have signed in and executed runs on the dashboard.</p>
              </div>
            ) : (
              <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2rem] p-6 shadow-2xl space-y-4 divide-y divide-slate-800/50">
                {historyList.map((ent, idx) => (
                  <div key={ent.id || idx} className={`flex items-center justify-between py-3.5 ${idx !== 0 ? 'pt-4 border-t border-slate-800/50' : ''}`}>
                    <div className="flex items-start gap-3">
                      <div className={`p-2.5 rounded-xl bg-slate-950/60 mt-0.5 border ${ent.type === "meal" ? "border-indigo-900/20 text-indigo-400" : "border-amber-900/20 text-amber-500"}`}>
                        {ent.type === "meal" ? <ChefHat className="w-4 h-4" /> : <Pizza className="w-4 h-4" />}
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-base font-bold text-slate-200">{ent.itemName}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold tracking-wide uppercase ${
                            ent.type === "meal" ? "bg-indigo-500/10 text-indigo-400" : "bg-amber-500/10 text-amber-450"
                          }`}>
                            {ent.type}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right text-xs font-mono text-slate-500">
                      <div>{new Date(ent.pickedAt).toLocaleDateString()}</div>
                      <div>{new Date(ent.pickedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* Configurations Settings preferences */}
        {activeTab === "settings" && (
          <div className="max-w-2xl mx-auto bg-slate-900/40 backdrop-blur-md border border-slate-800/80 rounded-[2.5rem] p-6 md:p-8 shadow-2xl space-y-8">
            <div className="flex items-center gap-2 border-b border-slate-800/60 pb-4">
              <SettingsIcon className="w-5 h-5 text-indigo-400 animate-spin-slow" />
              <h2 className="text-xl font-bold text-slate-100 tracking-tight">Dietaries & Location Preference</h2>
            </div>

            {/* Profile cards */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider block">Account Summary</h3>
              <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-[1.5rem] flex items-center gap-4">
                <img 
                  src={userProfile?.avatar || currentUser.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150"} 
                  alt="Avatar details"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl border border-slate-800/60"
                />
                <div>
                  <span className="text-base font-bold text-slate-200 block">{userProfile?.name}</span>
                  <span className="text-xs text-slate-500 font-mono block">{userProfile?.email}</span>
                </div>
              </div>
            </div>

            {/* Dietary Exclusion Lists Settings */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-col">
                <span className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider block">Preferences & Dining Style Profile</span>
                <span className="text-xs text-slate-500 mt-0.5">Toggle dietary options or dining vibes that remain set automatically on startup across sessions.</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                {DIET_OPTIONS.map(opt => {
                  const checkValue = userProfile?.dietFilters.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleToggleDietFilter(opt.id)}
                      className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        checkValue 
                          ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30"
                          : "bg-slate-950/60 text-slate-400 border-slate-800/80 hover:border-slate-700"
                      }`}
                    >
                      <div>
                        <span className="text-sm font-bold block">{opt.label}</span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">Filter matching items</span>
                      </div>
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                        checkValue ? "bg-indigo-500/20 border-indigo-500" : "border-slate-800 bg-slate-950/40"
                      }`}>
                        {checkValue && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Coordinates Check */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider block">Terminal Coordinates</span>
              <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-[1.5rem] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs text-slate-550 block">Identified coordinates used for nearby maps retrieval:</span>
                  <span className="text-sm font-mono text-slate-350 font-semibold block">
                    {coords ? `${coords.lat.toFixed(6)}° N, ${coords.lng.toFixed(6)}° W` : "Not detected yet"}
                  </span>
                </div>
                <button
                  onClick={triggerGeolocationDetection}
                  className="py-2.5 px-4 rounded-xl border border-slate-800/80 text-xs font-bold text-slate-300 hover:text-white bg-slate-900/60 hover:bg-slate-850 transition-colors cursor-pointer"
                >
                  Locate Now
                </button>
              </div>
            </div>

          </div>
        )}

        {/* Admin and moderation control dashboard view */}
        {activeTab === "admin" && isUserAdmin && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
                  <Shield className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-100 tracking-tight">แผงควบคุมระบบดูแลแอป (Admin Console)</h2>
                  <p className="text-slate-500 text-xs">Manage active app diners, audit usage metrics, and revoke access credentials in real-time.</p>
                </div>
              </div>

              {/* Action buttons */}
              <button
                onClick={loadAllUsers}
                className="py-2.5 px-4 rounded-xl border border-slate-800/80 text-xs font-mono font-bold text-slate-300 hover:text-white bg-slate-900/60 hover:bg-slate-800 transition-all flex items-center gap-2 cursor-pointer"
                disabled={usersLoading}
              >
                {usersLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" /> : <RotateCw className="w-3.5 h-3.5" />}
                Refresh Directory
              </button>
            </div>

            {/* Error notifications */}
            {adminError && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs flex flex-col gap-1.5 max-w-xl">
                <span className="font-semibold text-rose-300">⚠️ Failed to Load Directory</span>
                <p>{adminError}</p>
              </div>
            )}

            {/* Global metrics grid matching the elegant Bento-box styling */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-[1.5rem] p-4 flex items-center gap-4 shadow-xl">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/25">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs text-slate-550 block font-mono uppercase tracking-wider">Total Diners</span>
                  <span className="text-2xl font-bold font-display text-white">{allUsers.length}</span>
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800/80 rounded-[1.5rem] p-4 flex items-center gap-4 shadow-xl">
                <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/25">
                  <Ban className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <span className="text-xs text-slate-550 block font-mono uppercase tracking-wider">Banned Users</span>
                  <span className="text-2xl font-bold font-display text-rose-400">{allUsers.filter(u => u.isBanned === true).length}</span>
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800/80 rounded-[1.5rem] p-4 flex items-center gap-4 shadow-xl">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/25">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs text-slate-550 block font-mono uppercase tracking-wider">Admin Whitelist</span>
                  <span className="text-2xl font-bold font-display text-emerald-400">
                    {allUsers.filter(u => u.role === "admin" || u.email === "3mbr1z0@gmail.com").length || 1}
                  </span>
                </div>
              </div>
            </div>

            {/* Master Detail Controls Panel Container */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: User Search & List Directory */}
              <div className="lg:col-span-5 bg-slate-900/20 rounded-[2rem] border border-slate-800/80 p-5 space-y-4 shadow-xl h-[560px] flex flex-col justify-start">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-300 font-sans">Diner Registration Directory</h3>
                  <p className="text-slate-500 text-[11px]">Real-time user registry retrieved from secure Firestore shards.</p>
                </div>

                {/* Directory Search Field Custom Input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, email, or UID..."
                    className="w-full bg-slate-950/60 border border-slate-850 focus:border-indigo-500/50 rounded-xl py-2 px-10 text-xs text-slate-200 placeholder-slate-550 focus:outline-none transition-colors"
                  />
                </div>

                {/* Directory list scroll bar */}
                <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
                  {usersLoading ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs font-mono space-y-2 py-10">
                      <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
                      <span>Retrieving directory records...</span>
                    </div>
                  ) : allUsers.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-xs py-10">
                      No registered user accounts found.
                    </div>
                  ) : (
                    (() => {
                      const filtered = allUsers.filter(u => {
                        const q = searchQuery.toLowerCase();
                        return (
                          (u.name || "").toLowerCase().includes(q) ||
                          (u.email || "").toLowerCase().includes(q) ||
                          (u.uid || "").toLowerCase().includes(q)
                        );
                      });

                      if (filtered.length === 0) {
                        return (
                          <div className="h-full flex items-center justify-center text-slate-500 text-xs py-10">
                            No match found for "{searchQuery}"
                          </div>
                        );
                      }

                      return filtered.map(u => {
                        const isSel = selectedUser?.uid === u.uid;
                        const isBan = u.isBanned === true;
                        const isAdm = u.role === "admin" || u.email === "3mbr1z0@gmail.com";
                        return (
                          <button
                            key={u.uid}
                            onClick={() => setSelectedUser(u)}
                            className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                              isSel 
                                ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-300 shadow-md animate-none"
                                : "bg-slate-950/50 border-slate-850 hover:border-slate-800 text-slate-300 hover:text-white"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={u.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150"}
                                alt="avatar"
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-lg object-cover border border-slate-800 bg-slate-950"
                              />
                              <div className="max-w-[140px] md:max-w-[200px] lg:max-w-[140px] overflow-hidden">
                                <span className="text-xs font-bold block truncate">{u.name || "Unknown Diner"}</span>
                                <span className="text-[10px] text-slate-500 font-mono block truncate">{u.email}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 pr-1">
                              {isAdm && (
                                <span className="text-[9px] font-mono font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-1.5 py-0.5 rounded">
                                  Admin
                                </span>
                              )}
                              {isBan && (
                                <span className="text-[9px] font-mono font-bold bg-rose-500/15 text-rose-405 border border-rose-500/20 px-1.5 py-0.5 rounded animate-pulse">
                                  Banned
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      });
                    })()
                  )}
                </div>
              </div>

              {/* Right Column: User Details Sheet & Management controls */}
              <div className="lg:col-span-7 bg-slate-900/40 border border-slate-800/80 rounded-[2rem] p-6 shadow-2xl h-[560px] flex flex-col justify-between">
                {!selectedUser ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                    <div className="p-4 rounded-full bg-slate-950/50 border border-slate-850 text-slate-600 shadow-inner">
                      <Shield className="w-10 h-10 animate-pulse text-indigo-500" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-slate-300 text-sm font-bold block">No user selected for moderation</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                        Select a diner account from the directory tree to inspect their custom recipes, bookmark collections, and lock or restore their platform access.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col justify-between space-y-6">
                    {/* Header: User Profiling */}
                    <div className="space-y-5">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between border-b border-slate-800/60 pb-5">
                        <div className="flex items-center gap-4">
                          <img
                            src={selectedUser.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150"}
                            alt={selectedUser.name}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-2xl object-cover border-2 border-slate-850 shadow-md"
                          />
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-lg font-bold text-slate-200 block leading-tight">{selectedUser.name}</span>
                              {selectedUser.role === "admin" || selectedUser.email === "3mbr1z0@gmail.com" ? (
                                <span className="text-[9px] font-mono font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                                  System Admin
                                </span>
                              ) : (
                                <span className="text-[9px] font-mono bg-slate-950/60 text-slate-400 px-1.5 py-0.5 rounded border border-slate-850">
                                  Standard User
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-550 font-mono block mt-0.5">{selectedUser.email || "No Email Verified"}</span>
                          </div>
                        </div>

                        {/* Ban / Active Indicator */}
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] text-slate-550 block font-mono uppercase tracking-widest leading-none">Diner Access Status</span>
                          <span className={`text-xs font-bold leading-none block mt-1.5 ${selectedUser.isBanned === true ? "text-rose-400 animate-pulse" : "text-emerald-400"}`}>
                            {selectedUser.isBanned === true ? "🔴 ACCOUNTS SUSPENDED / BANNED" : "🟢 ACTIVE ALLOWED ACCESS"}
                          </span>
                        </div>
                      </div>

                      {/* Detailed User metadata summary list */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-950/40 border border-slate-850/80 p-3.5 rounded-xl space-y-1">
                          <span className="text-[10px] uppercase font-mono text-slate-500 block">UID Identifier</span>
                          <span className="text-xs text-slate-300 font-mono block truncate" title={selectedUser.uid}>
                            {selectedUser.uid}
                          </span>
                        </div>
                        <div className="bg-slate-950/40 border border-slate-850/80 p-3.5 rounded-xl space-y-1">
                          <span className="text-[10px] uppercase font-mono text-slate-500 block">Registered on</span>
                          <span className="text-xs text-slate-300 font-mono block">
                            {selectedUser.createdAt ? (
                              (typeof selectedUser.createdAt === 'object' && selectedUser.createdAt.seconds)
                                ? new Date(selectedUser.createdAt.seconds * 1000).toLocaleDateString()
                                : new Date(selectedUser.createdAt).toLocaleDateString()
                            ) : "Prior historical records"}
                          </span>
                        </div>
                      </div>

                      {/* Core Usage Log inspection summary (Firestore items counters) */}
                      <div className="border border-slate-800 bg-slate-950/20 p-5 rounded-2xl space-y-3.5">
                        <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest block">Usage Statistics Profile</h4>
                        
                        {statsLoading ? (
                          <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500 font-mono">
                            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                            <span>Interrogating profile collections...</span>
                          </div>
                        ) : selectedUserStats ? (
                          <div className="grid grid-cols-3 gap-3 text-center animate-none">
                            <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-850">
                              <span className="text-2xl font-extrabold font-display text-white block">{selectedUserStats.foodItemsCount}</span>
                              <span className="text-[10px] uppercase font-mono text-slate-500 block mt-1">Recipes</span>
                            </div>
                            <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-850">
                              <span className="text-2xl font-extrabold font-display text-white block">{selectedUserStats.favoritesCount}</span>
                              <span className="text-[10px] uppercase font-mono text-slate-500 block mt-1">Favorites</span>
                            </div>
                            <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-850">
                              <span className="text-2xl font-extrabold font-display text-white block">{selectedUserStats.historyCount}</span>
                              <span className="text-[10px] uppercase font-mono text-slate-500 block mt-1">Spins</span>
                            </div>
                          </div>
                        ) : (
                          <div className="py-4 text-xs text-slate-500 text-center">
                            Could not load subcollection metrics.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer / Moderation Action Section */}
                    <div className="border-t border-slate-850 pt-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-slate-305 block">Diner Access Ban Control</span>
                          <p className="text-[10px] text-slate-500">Revoking credentials results in instant shutdown of client queries.</p>
                        </div>

                        {/* Ban trigger execution with verification details */}
                        <button
                          onClick={() => handleToggleUserBan(selectedUser)}
                          disabled={banInProgress !== null || selectedUser.uid === currentUser?.uid}
                          className={`py-3 px-6 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg ${
                            selectedUser.isBanned === true
                              ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/40"
                              : "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40"
                          } disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                          {banInProgress === selectedUser.uid ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                              Processing...
                            </>
                          ) : selectedUser.isBanned === true ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              ปลดแบนผู้ใช้ (Unban Account)
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              แบนผู้ใช้นี้ (Ban Diner Profile)
                            </>
                          )}
                        </button>
                      </div>

                      {/* Safeguard text */}
                      {selectedUser.uid === currentUser?.uid && (
                        <p className="text-[10px] text-amber-400 font-mono text-center">
                          ⚠️ Self-safeguard active: You are currently logged in as this administrator. Revocation actions are disabled.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

            </div>

          </div>
        )}
      </main>

      {/* Styled Float Bottom Navigation Bar - Floating Bento Dock */}
      <div className="h-28 sm:h-20" /> {/* Spacer so content doesn't get covered */}
      <nav 
        id="app_global_navigation" 
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-lg w-[calc(100%-2rem)] bg-slate-900/80 backdrop-blur-lg border border-slate-800/80 px-6 py-2.5 rounded-full shadow-2xl flex items-center justify-between"
      >
        <button
          onClick={() => setActiveTab("home")}
          className={`flex flex-col items-center gap-1 py-1 transition-all hover:scale-105 active:scale-95 cursor-pointer relative ${activeTab === "home" ? "text-indigo-400 font-semibold" : "text-slate-550 hover:text-slate-300"}`}
        >
          <Compass className="w-4 h-4" />
          <span className="text-[9px] font-mono tracking-wider">Wheel</span>
          {activeTab === "home" && <div className="absolute bottom-[-6px] w-5 h-[3px] bg-indigo-500 rounded-full animate-pulse" />}
        </button>

        <button
          onClick={() => setActiveTab("custom-list")}
          className={`flex flex-col items-center gap-1 py-1 transition-all hover:scale-105 active:scale-95 cursor-pointer relative ${activeTab === "custom-list" ? "text-indigo-400 font-semibold" : "text-slate-550 hover:text-slate-300"}`}
        >
          <List className="w-4 h-4" />
          <span className="text-[9px] font-mono tracking-wider">Curate</span>
          {activeTab === "custom-list" && <div className="absolute bottom-[-6px] w-5 h-[3px] bg-indigo-500 rounded-full animate-pulse" />}
        </button>

        <button
          onClick={() => setActiveTab("favorites")}
          className={`flex flex-col items-center gap-1 py-1 transition-all hover:scale-105 active:scale-95 cursor-pointer relative ${activeTab === "favorites" ? "text-indigo-400 font-semibold" : "text-slate-550 hover:text-slate-300"}`}
        >
          <Heart className="w-4 h-4" />
          <span className="text-[9px] font-mono tracking-wider">Favorites</span>
          {activeTab === "favorites" && <div className="absolute bottom-[-6px] w-5 h-[3px] bg-indigo-500 rounded-full animate-pulse" />}
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`flex flex-col items-center gap-1 py-1 transition-all hover:scale-105 active:scale-95 cursor-pointer relative ${activeTab === "history" ? "text-indigo-400 font-semibold" : "text-slate-550 hover:text-slate-300"}`}
        >
          <History className="w-4 h-4" />
          <span className="text-[9px] font-mono tracking-wider">History</span>
          {activeTab === "history" && <div className="absolute bottom-[-6px] w-5 h-[3px] bg-indigo-500 rounded-full animate-pulse" />}
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={`flex flex-col items-center gap-1 py-1 transition-all hover:scale-105 active:scale-95 cursor-pointer relative ${activeTab === "settings" ? "text-indigo-400 font-semibold" : "text-slate-550 hover:text-slate-300"}`}
        >
          <SettingsIcon className="w-4 h-4" />
          <span className="text-[9px] font-mono tracking-wider">Settings</span>
          {activeTab === "settings" && <div className="absolute bottom-[-6px] w-5 h-[3px] bg-indigo-500 rounded-full animate-pulse" />}
        </button>

        {isUserAdmin && (
          <button
            onClick={() => setActiveTab("admin")}
            className={`flex flex-col items-center gap-1 py-1 transition-all hover:scale-105 active:scale-95 cursor-pointer relative ${activeTab === "admin" ? "text-indigo-400 font-semibold animate-none" : "text-slate-550 hover:text-slate-300"}`}
          >
            <Shield className="w-4 h-4 text-indigo-400" />
            <span className="text-[9px] font-mono tracking-wider">Admin</span>
            {activeTab === "admin" && <div className="absolute bottom-[-6px] w-5 h-[3px] bg-indigo-500 rounded-full animate-pulse" />}
          </button>
        )}
      </nav>

    </div>
  );
}
