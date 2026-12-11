export interface LocationData {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  country: string;
}

export type LocationPreference = "gps" | "manual";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const DEFAULT_MAP_REGION = {
  latitude: 6.9271,
  longitude: 79.8612,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export const POPULAR_LOCATIONS: LocationData[] = [
  {
    latitude: 6.9271,
    longitude: 79.8612,
    address: "Colombo, Western Province, Sri Lanka",
    city: "Colombo",
    country: "Sri Lanka",
  },
  {
    latitude: 7.2906,
    longitude: 80.6337,
    address: "Kandy, Central Province, Sri Lanka",
    city: "Kandy",
    country: "Sri Lanka",
  },
  {
    latitude: 6.0535,
    longitude: 80.221,
    address: "Galle, Southern Province, Sri Lanka",
    city: "Galle",
    country: "Sri Lanka",
  },
  {
    latitude: 7.2008,
    longitude: 79.8737,
    address: "Negombo, Western Province, Sri Lanka",
    city: "Negombo",
    country: "Sri Lanka",
  },
  {
    latitude: 6.7132,
    longitude: 79.9074,
    address: "Panadura, Western Province, Sri Lanka",
    city: "Panadura",
    country: "Sri Lanka",
  },
  {
    latitude: 6.773,
    longitude: 79.8816,
    address: "Moratuwa, Western Province, Sri Lanka",
    city: "Moratuwa",
    country: "Sri Lanka",
  },
  {
    latitude: 7.4818,
    longitude: 80.3609,
    address: "Kurunegala, North Western Province, Sri Lanka",
    city: "Kurunegala",
    country: "Sri Lanka",
  },
  {
    latitude: 9.6615,
    longitude: 80.0255,
    address: "Jaffna, Northern Province, Sri Lanka",
    city: "Jaffna",
    country: "Sri Lanka",
  },
];

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * Checks whether coordinates are valid finite geographic coordinates.
 */
export function hasValidCoordinates(
  latitude: unknown,
  longitude: unknown
): latitude is number {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    !(latitude === 0 && longitude === 0)
  );
}

/**
 * Extracts coordinates from a business document, supporting both the nested
 * `business.location` object and legacy top-level `latitude`/`longitude`.
 */
export function extractBusinessCoordinates(business: any): Coordinates | null {
  if (!business) return null;

  const nestedLat = business.location?.latitude;
  const nestedLng = business.location?.longitude;

  if (hasValidCoordinates(nestedLat, nestedLng)) {
    return { latitude: nestedLat, longitude: nestedLng };
  }

  if (hasValidCoordinates(business.latitude, business.longitude)) {
    return { latitude: business.latitude, longitude: business.longitude };
  }

  return null;
}

/**
 * Extracts human-readable location summary from a business document.
 */
export function getBusinessLocationText(business: any): string {
  if (!business) return "Location unavailable";

  if (business.location?.city && business.location?.country) {
    return `${business.location.city}, ${business.location.country}`;
  }

  if (business.location?.address) {
    return business.location.address;
  }

  if (business.address) {
    return business.address;
  }

  return "Location unavailable";
}

/**
 * Calculates great-circle distance between two coordinates in kilometers using Haversine formula.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

/**
 * Formats a distance in km for UI display (e.g., "1.2 km away", "5 km away").
 */
export function formatDistance(distanceKm: number | null | undefined): string {
  if (distanceKm === null || distanceKm === undefined || !Number.isFinite(distanceKm)) {
    return "";
  }

  if (distanceKm < 0.1) {
    return "0.1 km away";
  }

  const rounded =
    distanceKm >= 10 ? Math.round(distanceKm) : Number(distanceKm.toFixed(1));

  return `${rounded} km away`;
}

/**
 * Formats a short label for the Home/Discover location pill (e.g., "Colombo, Sri Lanka").
 */
export function formatShortLocation(location: LocationData | null): string {
  if (!location) {
    return "Select Location";
  }

  if (location.city && location.country) {
    return `${location.city}, ${location.country}`;
  }

  if (location.city) {
    return location.city;
  }

  if (location.address) {
    const parts = location.address
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}, ${parts[parts.length - 1]}`;
    }
    return location.address;
  }

  return `${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}`;
}
