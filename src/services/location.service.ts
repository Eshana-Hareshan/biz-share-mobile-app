import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

import { auth, db } from "@/services/firebase/config";
import {
  LocationData,
  LocationPreference,
  POPULAR_LOCATIONS,
  hasValidCoordinates,
} from "@/utils/location";

const STORAGE_LOCATION_KEY = "@bizshare:selected_location";
const STORAGE_PREFERENCE_KEY = "@bizshare:location_preference";

export interface SavedLocationState {
  location: LocationData | null;
  preference: LocationPreference | null;
}

const buildAddressString = (parts: (string | null | undefined)[]): string => {
  const unique: string[] = [];
  for (const part of parts) {
    const trimmed = part?.trim();
    if (trimmed && !unique.includes(trimmed)) {
      unique.push(trimmed);
    }
  }
  return unique.join(", ");
};

const parseExpoAddress = (
  item: Location.LocationGeocodedAddress,
  latitude: number,
  longitude: number
): LocationData => {
  const city =
    item.city ||
    item.subregion ||
    item.district ||
    item.region ||
    "Unknown Area";
  const country = item.country || "Sri Lanka";
  const streetLine =
    item.name && item.street && item.name !== item.street
      ? `${item.name}, ${item.street}`
      : item.street || item.name || "";

  const address =
    buildAddressString([
      streetLine,
      item.district,
      item.city || item.subregion,
      item.region,
      item.country,
    ]) || `${city}, ${country}`;

  return {
    latitude,
    longitude,
    address,
    city,
    country,
  };
};

const parseNominatimItem = (item: any): LocationData | null => {
  const lat = Number(item?.lat);
  const lon = Number(item?.lon);
  if (!hasValidCoordinates(lat, lon)) return null;

  const addr = item.address || {};
  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.suburb ||
    addr.municipality ||
    addr.state_district ||
    addr.county ||
    addr.state ||
    "Selected Location";
  const country = addr.country || "";

  const address =
    item.display_name ||
    buildAddressString([
      addr.road || addr.neighbourhood,
      city,
      addr.state,
      country,
    ]) ||
    `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

  return {
    latitude: lat,
    longitude: lon,
    address,
    city,
    country,
  };
};

/**
 * Checks whether foreground location permission is already granted without prompting.
 */
export async function hasLocationPermission(): Promise<boolean> {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

/**
 * Requests foreground location permission when triggered by the user.
 */
export async function requestLocationPermission(): Promise<boolean> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === "granted";
  } catch {
    return false;
  }
}

/**
 * Reverse geocodes coordinates into a readable LocationData object.
 * Uses expo-location when permission is granted and falls back to OpenStreetMap Nominatim
 * so manual map placement still resolves readable addresses when GPS permission is denied.
 */
export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number
): Promise<LocationData> {
  try {
    const permitted = await hasLocationPermission();
    if (permitted) {
      const results = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      if (results && results.length > 0) {
        return parseExpoAddress(results[0], latitude, longitude);
      }
    }
  } catch (error) {
    console.log("Expo reverseGeocode fallback triggered:", error);
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        latitude
      )}&lon=${encodeURIComponent(longitude)}&addressdetails=1`,
      {
        headers: {
          "User-Agent": "BizShareMobileApp/1.0",
          Accept: "application/json",
        },
      }
    );

    if (response.ok) {
      const data = await response.json();
      const parsed = parseNominatimItem({
        ...data,
        lat: latitude,
        lon: longitude,
      });
      if (parsed) return parsed;
    }
  } catch (error) {
    console.log("Nominatim reverse geocode error:", error);
  }

  return {
    latitude,
    longitude,
    address: `Pinned Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
    city: "Selected Area",
    country: "",
  };
}

/**
 * Gets the user's current GPS position and converts it into a readable address.
 * Throws a user-friendly error if permission is denied or location services are unavailable.
 */
export async function getCurrentGPSLocation(): Promise<LocationData> {
  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new Error(
      "Location services are turned off on your device. Please enable GPS or select a location manually."
    );
  }

  const granted = await requestLocationPermission();
  if (!granted) {
    throw new Error(
      "Location permission was denied. You can search and select your location manually instead."
    );
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = position.coords;
  return reverseGeocodeCoordinates(latitude, longitude);
}

/**
 * Searches locations by place name or address.
 * Works even when GPS permission is denied via OpenStreetMap Nominatim + local quick cities.
 */
export async function searchLocationsByQuery(
  queryText: string
): Promise<LocationData[]> {
  const q = queryText.trim();
  if (!q) {
    return POPULAR_LOCATIONS;
  }

  const results: LocationData[] = [];

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&q=${encodeURIComponent(
        q
      )}`,
      {
        headers: {
          "User-Agent": "BizShareMobileApp/1.0",
          Accept: "application/json",
        },
      }
    );

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data)) {
        for (const item of data) {
          const parsed = parseNominatimItem(item);
          if (parsed) {
            results.push(parsed);
          }
        }
      }
    }
  } catch (error) {
    console.log("Nominatim search error:", error);
  }

  // Fallback to Expo native geocoder if permission is granted and Nominatim returned nothing
  if (results.length === 0) {
    try {
      const permitted = await hasLocationPermission();
      if (permitted) {
        const geocoded = await Location.geocodeAsync(q);
        for (const coords of geocoded.slice(0, 3)) {
          if (hasValidCoordinates(coords.latitude, coords.longitude)) {
            const addr = await reverseGeocodeCoordinates(
              coords.latitude,
              coords.longitude
            );
            results.push(addr);
          }
        }
      }
    } catch (error) {
      console.log("Expo geocode fallback error:", error);
    }
  }

  // Include matching curated cities if still empty
  if (results.length === 0) {
    const lower = q.toLowerCase();
    return POPULAR_LOCATIONS.filter(
      (loc) =>
        loc.city.toLowerCase().includes(lower) ||
        loc.address.toLowerCase().includes(lower)
    );
  }

  return results;
}

/**
 * Saves the user's selected location locally and syncs to Firestore `users/{uid}` when signed in.
 */
export async function saveUserSelectedLocation(
  location: LocationData | null,
  preference: LocationPreference | null
): Promise<void> {
  try {
    if (location) {
      await AsyncStorage.setItem(
        STORAGE_LOCATION_KEY,
        JSON.stringify(location)
      );
    } else {
      await AsyncStorage.removeItem(STORAGE_LOCATION_KEY);
    }

    if (preference) {
      await AsyncStorage.setItem(STORAGE_PREFERENCE_KEY, preference);
    } else {
      await AsyncStorage.removeItem(STORAGE_PREFERENCE_KEY);
    }
  } catch (error) {
    console.log("AsyncStorage save location error:", error);
  }

  const user = auth.currentUser;
  if (user) {
    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          selectedLocation: location,
          locationPreference: preference,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      console.log("Firestore save selectedLocation error:", error);
    }
  }
}

/**
 * Loads the persisted user selected location without triggering permission prompts
 * and without overwriting a manually selected location with GPS coordinates.
 */
export async function loadUserSelectedLocation(): Promise<SavedLocationState> {
  let localLocation: LocationData | null = null;
  let localPreference: LocationPreference | null = null;

  try {
    const [rawLoc, rawPref] = await Promise.all([
      AsyncStorage.getItem(STORAGE_LOCATION_KEY),
      AsyncStorage.getItem(STORAGE_PREFERENCE_KEY),
    ]);

    if (rawLoc) {
      const parsed = JSON.parse(rawLoc);
      if (hasValidCoordinates(parsed?.latitude, parsed?.longitude)) {
        localLocation = parsed;
      }
    }

    if (rawPref === "gps" || rawPref === "manual") {
      localPreference = rawPref;
    }
  } catch (error) {
    console.log("AsyncStorage load location error:", error);
  }

  if (localLocation) {
    return { location: localLocation, preference: localPreference };
  }

  // Fallback to Firestore user profile if local storage doesn't have it yet
  const user = auth.currentUser;
  if (user) {
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const data = snap.data();
        const remoteLoc = data?.selectedLocation;
        const remotePref =
          data?.locationPreference === "gps" ||
          data?.locationPreference === "manual"
            ? data.locationPreference
            : null;

        if (hasValidCoordinates(remoteLoc?.latitude, remoteLoc?.longitude)) {
          await AsyncStorage.setItem(
            STORAGE_LOCATION_KEY,
            JSON.stringify(remoteLoc)
          );
          if (remotePref) {
            await AsyncStorage.setItem(STORAGE_PREFERENCE_KEY, remotePref);
          }
          return { location: remoteLoc, preference: remotePref };
        }
      }
    } catch (error) {
      console.log("Firestore load selectedLocation error:", error);
    }
  }

  return { location: null, preference: localPreference };
}
