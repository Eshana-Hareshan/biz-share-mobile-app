export type ListingType = "PRODUCT" | "SERVICE";

export interface CategoryOption {
  id: string;
  name: string;
  description: string;
  listingType: ListingType;
  icon: string;
}

export const PRODUCT_CATEGORIES: CategoryOption[] = [
  {
    id: "prod_groceries",
    name: "Groceries & Pantry Staples",
    description: "Rice, flour, spices, cooking oil, grains, canned goods.",
    listingType: "PRODUCT",
    icon: "🛒",
  },
  {
    id: "prod_produce",
    name: "Fresh Produce",
    description: "Fruits, vegetables, fresh herbs.",
    listingType: "PRODUCT",
    icon: "🥬",
  },
  {
    id: "prod_dairy_bakery",
    name: "Dairy, Bakery & Eggs",
    description: "Milk, cheese, yogurt, butter, bread, pastries.",
    listingType: "PRODUCT",
    icon: "🥐",
  },
  {
    id: "prod_meat_seafood",
    name: "Meat, Poultry & Seafood",
    description: "Chicken, fish, beef, mutton, frozen meats.",
    listingType: "PRODUCT",
    icon: "🥩",
  },
  {
    id: "prod_beverages",
    name: "Beverages",
    description: "Tea, coffee, juices, bottled water, soft drinks, energy drinks.",
    listingType: "PRODUCT",
    icon: "🥤",
  },
  {
    id: "prod_snacks",
    name: "Snacks & Confectionery",
    description: "Biscuits, chocolates, chips, nuts, sweets.",
    listingType: "PRODUCT",
    icon: "🍫",
  },
  {
    id: "prod_personal_care",
    name: "Personal Care & Toiletries",
    description: "Soap, shampoo, toothpaste, skincare, deodorants, grooming items.",
    listingType: "PRODUCT",
    icon: "🧴",
  },
  {
    id: "prod_household",
    name: "Household & Cleaning Supplies",
    description: "Detergents, dishwashing liquid, floor cleaners, trash bags, tissues.",
    listingType: "PRODUCT",
    icon: "🧹",
  },
  {
    id: "prod_baby_kids",
    name: "Baby & Kids Care",
    description: "Diapers, baby food, wipes, baby lotion, toys.",
    listingType: "PRODUCT",
    icon: "🧸",
  },
  {
    id: "prod_otc_pharmacy",
    name: "Health & Over-the-Counter (OTC) Pharmacy",
    description: "Pain relievers, vitamins, first-aid supplies, sanitizers, masks.",
    listingType: "PRODUCT",
    icon: "💊",
  },
  {
    id: "prod_pet_supplies",
    name: "Pet Supplies",
    description: "Pet food, litter, pet grooming products, accessories.",
    listingType: "PRODUCT",
    icon: "🐾",
  },
  {
    id: "prod_clothing",
    name: "Clothing & Footwear",
    description: "Everyday wear, undergarments, socks, casual shoes, slippers.",
    listingType: "PRODUCT",
    icon: "👕",
  },
  {
    id: "prod_electronics",
    name: "Electronics & Mobile Accessories",
    description: "Chargers, cables, earphones, power banks, batteries, light bulbs.",
    listingType: "PRODUCT",
    icon: "🔌",
  },
  {
    id: "prod_stationery",
    name: "Stationery & Office Supplies",
    description: "Notebooks, pens, printer paper, envelopes, folders.",
    listingType: "PRODUCT",
    icon: "📓",
  },
  {
    id: "prod_kitchenware",
    name: "Kitchenware & Home Essentials",
    description: "Utensils, storage containers, cookware, towels, bedding.",
    listingType: "PRODUCT",
    icon: "🍳",
  },
  {
    id: "prod_hardware",
    name: "Hardware & DIY Tools",
    description: "Screwdrivers, tape, glue, paint, basic plumbing/electrical parts.",
    listingType: "PRODUCT",
    icon: "🔧",
  },
  {
    id: "prod_automotive",
    name: "Automotive & Bike Accessories",
    description: "Engine oil, car wash liquid, air fresheners, helmets.",
    listingType: "PRODUCT",
    icon: "🏍️",
  },
  {
    id: "prod_travel_luggage",
    name: "Travel & Luggage",
    description: "Suitcases, backpacks, duffel bags, travel pouches, packing cubes, luggage tags.",
    listingType: "PRODUCT",
    icon: "🧳",
  },
  {
    id: "prod_travel_gear",
    name: "Travel Accessories & Gear",
    description: "Neck pillows, eye masks, universal travel adapters, portable luggage scales, passport holders, padlocks.",
    listingType: "PRODUCT",
    icon: "✈️",
  },
  {
    id: "prod_outdoor_camping",
    name: "Outdoor & Camping Gear",
    description: "Tents, sleeping bags, trekking poles, flashlights, reusable water bottles, raincoats.",
    listingType: "PRODUCT",
    icon: "⛺",
  },
];

export const SERVICE_CATEGORIES: CategoryOption[] = [
  {
    id: "srv_home_cleaning",
    name: "Home Cleaning & Housekeeping",
    description: "Deep cleaning, maid services, sofa/carpet shampooing, pest control.",
    listingType: "SERVICE",
    icon: "🧽",
  },
  {
    id: "srv_plumbing_electrical",
    name: "Plumbing & Electrical Repairs",
    description: "Pipe leak repairs, wiring, switch/fan installation, water pump maintenance.",
    listingType: "SERVICE",
    icon: "⚡",
  },
  {
    id: "srv_appliance_repair",
    name: "Appliance Repair & Servicing",
    description: "AC servicing, refrigerator, washing machine, microwave, and TV repair.",
    listingType: "SERVICE",
    icon: "❄️",
  },
  {
    id: "srv_carpentry_painting",
    name: "Carpentry, Masonry & Painting",
    description: "Furniture repair, door locks, tiling, house painting, minor renovations.",
    listingType: "SERVICE",
    icon: "🪚",
  },
  {
    id: "srv_laundry",
    name: "Laundry & Dry Cleaning",
    description: "Wash & fold, ironing, dry cleaning, curtain/blanket washing.",
    listingType: "SERVICE",
    icon: "🧺",
  },
  {
    id: "srv_gardening",
    name: "Gardening & Landscaping",
    description: "Lawn mowing, tree trimming, garden maintenance.",
    listingType: "SERVICE",
    icon: "🌿",
  },
  {
    id: "srv_vehicle_maintenance",
    name: "Vehicle Maintenance & Repair",
    description: "Car wash, oil change, tire puncture repair, mechanical servicing, towing.",
    listingType: "SERVICE",
    icon: "🚗",
  },
  {
    id: "srv_transport",
    name: "Transport, Delivery & Logistics",
    description: "Taxi/ride-hailing, courier services, house moving/packers, goods transport.",
    listingType: "SERVICE",
    icon: "🚚",
  },
  {
    id: "srv_beauty_wellness",
    name: "Beauty, Salon & Wellness",
    description: "Haircuts, styling, facials, waxing, spa, massage therapy.",
    listingType: "SERVICE",
    icon: "💇",
  },
  {
    id: "srv_healthcare",
    name: "Healthcare & Nursing Care",
    description: "Doctor consultations, home nursing, physiotherapy, lab sample collection.",
    listingType: "SERVICE",
    icon: "🩺",
  },
  {
    id: "srv_fitness",
    name: "Fitness & Personal Training",
    description: "Gym memberships, yoga classes, personal trainers, dietitians.",
    listingType: "SERVICE",
    icon: "🏋️",
  },
  {
    id: "srv_education",
    name: "Education & Tutoring",
    description: "Academic tutoring, language classes, music/art lessons, skill workshops.",
    listingType: "SERVICE",
    icon: "📚",
  },
  {
    id: "srv_it_repair",
    name: "IT, Computer & Mobile Repair",
    description: "Phone screen replacement, laptop repair, software installation, Wi-Fi/network setup.",
    listingType: "SERVICE",
    icon: "💻",
  },
  {
    id: "srv_tailoring",
    name: "Tailoring & Alterations",
    description: "Clothing alterations, custom stitching, zipper/button replacement.",
    listingType: "SERVICE",
    icon: "🪡",
  },
  {
    id: "srv_financial_legal",
    name: "Financial, Legal & Consulting",
    description: "Tax filing, accounting, notary services, insurance agents, legal advice.",
    listingType: "SERVICE",
    icon: "⚖️",
  },
  {
    id: "srv_event_photo",
    name: "Event & Photography Services",
    description: "Catering, event decoration, photography/videography, sound/lighting rental.",
    listingType: "SERVICE",
    icon: "📸",
  },
  {
    id: "srv_pet_care",
    name: "Pet Care Services",
    description: "Pet grooming, dog walking, veterinary visits, pet boarding.",
    listingType: "SERVICE",
    icon: "🐶",
  },
  {
    id: "srv_tour_guides",
    name: "Tour Guides & Travel Planning",
    description: "Local tour guides, custom itinerary planning, travel agencies, visa assistance.",
    listingType: "SERVICE",
    icon: "🗺️",
  },
  {
    id: "srv_accommodation",
    name: "Accommodation & Stays",
    description: "Hotels, homestays, vacation rentals, resorts, camping site bookings.",
    listingType: "SERVICE",
    icon: "🏨",
  },
  {
    id: "srv_airport_rentals",
    name: "Airport Transfers & Vehicle Rentals",
    description: "Airport pickup/drop-off, chauffeur-driven cars, self-drive car/bike rentals, safari jeep rentals.",
    listingType: "SERVICE",
    icon: "🚐",
  },
  {
    id: "srv_ticketing_tours",
    name: "Ticketing & Tours",
    description: "Flight/train/bus ticket booking, day excursions, adventure/wildlife safari tours.",
    listingType: "SERVICE",
    icon: "🎟️",
  },
];

export const ALL_LISTING_CATEGORIES: CategoryOption[] = [
  ...PRODUCT_CATEGORIES,
  ...SERVICE_CATEGORIES,
];

export const BUSINESS_CATEGORIES: string[] = [
  "Food & Beverages",
  "Groceries & Supermarket",
  "Clothing & Fashion",
  "Beauty & Personal Care",
  "Electronics & Mobile",
  "Education & Tutoring",
  "Health & Wellness",
  "Home & Living",
  "Technology & IT",
  "Automotive & Transport",
  "Travel & Hospitality",
  "Home Services & Repairs",
  "Events & Photography",
  "Agriculture & Pet Care",
  "Financial & Legal",
  "Other",
];

/**
 * Returns only the categories belonging to the selected listing type.
 */
export function getCategoriesForListingType(
  listingType: ListingType
): CategoryOption[] {
  return listingType === "PRODUCT" ? PRODUCT_CATEGORIES : SERVICE_CATEGORIES;
}

/**
 * Looks up category metadata by exact name (case-insensitive).
 */
export function findCategoryByName(
  categoryName?: string | null,
  listingType?: ListingType
): CategoryOption | undefined {
  if (!categoryName) return undefined;
  const normalized = categoryName.trim().toLowerCase();
  const pool = listingType
    ? getCategoriesForListingType(listingType)
    : ALL_LISTING_CATEGORIES;
  return pool.find((cat) => cat.name.toLowerCase() === normalized);
}

/**
 * Checks whether a listing or business category matches a selected category filter.
 * Keeps backward compatibility with legacy free-text categories like "Food" or "Services".
 */
export function matchesCategoryFilter(
  itemCategory: string | undefined | null,
  selectedCategory: string,
  itemListingType?: ListingType | string
): boolean {
  if (!selectedCategory || selectedCategory === "All") {
    return true;
  }

  const normalizedSelected = selectedCategory.trim().toLowerCase();
  const normalizedItem = (itemCategory || "").trim().toLowerCase();

  if (normalizedItem === normalizedSelected) {
    return true;
  }

  // Support partial matching for legacy categories (e.g., "Food" matching "Food & Beverages")
  if (normalizedItem.includes(normalizedSelected)) {
    return true;
  }

  if (normalizedSelected === "services" && itemListingType === "SERVICE") {
    return true;
  }

  return false;
}
