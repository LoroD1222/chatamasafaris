import { client } from '@/lib/sanity'

export const tripCategoryOrder = ["Wildlife Safari", "Luxury Safari", "Zanzibar"] as const;

export type TripCategory = (typeof tripCategoryOrder)[number];

const activeTripCategories = new Set<string>(tripCategoryOrder);

const sanityImageHost = "cdn.sanity.io";
const fullResolutionImageWidth = 1920;
const cardImageWidth = 1200;

/**
 * Keep the original Sanity asset intact while asking its CDN for an efficient
 * browser-supported format at a resolution that exceeds every rendered size
 * on this site.
 */
function optimizedSanityImageUrl(url?: string | null, maxWidth = fullResolutionImageWidth) {
  if (!url) return null;

  try {
    const imageUrl = new URL(url);
    if (imageUrl.hostname !== sanityImageHost) return url;

    imageUrl.searchParams.set("auto", "format");
    imageUrl.searchParams.set("fit", "max");
    imageUrl.searchParams.set("w", String(maxWidth));
    return imageUrl.toString();
  } catch {
    return url;
  }
}

const categoryReassignmentsByTitle: Record<string, TripCategory> = {
  "12-Day Luxury Safari & Zanzibar Beach Escape": "Luxury Safari",
  "4 Days Luxury Tanzania Safari": "Luxury Safari",
  "5 Day Safari From Zanzibar": "Zanzibar",
  "6 Days Great Migration Safari from Zanzibar": "Wildlife Safari",
  "6 Days Semi-Luxury Great Migration Safari": "Wildlife Safari",
  "7-Day Budget Safari from Zanzibar": "Wildlife Safari",
};

const legacyCategoryNames: Record<string, TripCategory> = {
  "Wildlife Safari": "Wildlife Safari",
  Safari: "Wildlife Safari",
  "Luxury Safari": "Luxury Safari",
  Safaris: "Wildlife Safari",
  Honeymoon: "Luxury Safari",
  Zanzibar: "Zanzibar",
  "Zanzibar Extension": "Zanzibar",
};

export type TripCard = {
  slug: string;
  title: string;
  duration: string;
  route: string;
  season: string;
  tripType: string;
  priceValue: number | null;
  price: string;
  image: string;
  imageAlt: string;
}

export type RouteStop = {
  id: string;
  name: string;
  dayLabel: string;
  description?: string;
  /** Filled from the matching itinerary day so map popups always have stay details. */
  accommodation?: string;
  /** The day activity image, surfaced in the expanded route explorer. */
  activityImage?: { url: string; alt: string } | null;
  latitude: number;
  longitude: number;
  href?: string;
  markerLabel?: string;
};

export type TripDetail = {
  slug: string;
  title: string;
  duration: string;
  route: string;
  season: string;
  tripType: string;
  priceValue: number | null;
  price: string;
  heroImage: string;
  mapImage?: string | null;
  gallery: { url: string; alt: string }[];
  /** Optional editor-managed map stops. When absent, stops are made from the itinerary. */
  routeStops?: RouteStop[];
  shortDescription: string;
  overviewText: string;
  targetAudience: string[];
  featuredReviewQuote: string;
  tourForMeDescription: string;
  itinerary: {
    key: string;
    dayNumber: number;
    title: string;
    description: string;
    activities: string[];
    meals: string[];
    activityImage: { url: string; alt: string } | null;
    accommodation: string;
    accommodationImage: { url: string; alt: string } | null;
  }[];
  included: string[];
  notIncluded: string[];
  faqs: { question: string; answer: string }[];
  reviews: { quote: string; authorName: string; authorDetails: string }[];
  pricingTiers: { label: string; pricePerPerson: number }[];
  bestTimeSeasons: { period: string; highlight: string }[];
  reviewScore: number;
  reviewCount: number;
  popularityRank: number;
  totalTravellers: string;
  physicalRating: string;
  minAge: number;
  isFeatured: boolean;
  category: string;
}

type SanityTripCard = Omit<TripCard, "price" | "image" | "imageAlt" | "tripType"> & {
  tripType?: string | null;
  image?: string | null;
  imageAlt?: string | null;
};

type AccommodationImage = {
  name?: string | null;
  url?: string | null;
  alt?: string | null;
};

const accommodationNameStopWords = new Set([
  "accommodation",
  "and",
  "camp",
  "hotel",
  "if",
  "lodge",
  "or",
  "safari",
  "the",
  "tented",
]);

function accommodationNameTokens(name: string) {
  return name
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((token) => token && !accommodationNameStopWords.has(token));
}

function findAccommodationImage(name: string, images: AccommodationImage[]) {
  const targetTokens = accommodationNameTokens(name);
  if (targetTokens.length === 0) return null;

  const matches = images
    .filter((image): image is AccommodationImage & { name: string; url: string } => Boolean(image.name && image.url))
    .map((image) => {
      const candidateTokens = accommodationNameTokens(image.name);
      const sharedTokens = targetTokens.filter((token) => candidateTokens.includes(token));
      const isSingleTokenExactMatch = targetTokens.length === 1 && candidateTokens.includes(targetTokens[0]);

      return {
        image,
        sharedTokenCount: sharedTokens.length,
        isEligible: sharedTokens.length >= 2 || isSingleTokenExactMatch,
        lengthDifference: Math.abs(targetTokens.length - candidateTokens.length),
      };
    })
    .filter((match) => match.isEligible)
    .sort((left, right) =>
      right.sharedTokenCount - left.sharedTokenCount || left.lengthDifference - right.lengthDifference
    );

  return matches[0]?.image ?? null;
}

function fallbackMealsForDay(title: string, index: number, totalDays: number) {
  const normalizedTitle = title.toLowerCase();

  if (normalizedTitle.includes("arrival")) return ["Dinner"];
  if (normalizedTitle.includes("departure")) return ["Breakfast"];
  if (totalDays === 1) return ["Lunch"];
  if (index === 0) return ["Lunch", "Dinner"];
  if (index === totalDays - 1) return ["Breakfast", "Lunch"];

  return ["Breakfast", "Lunch", "Dinner"];
}

/**
 * Exact locations used only when a legacy trip has not yet been assigned
 * editor-managed routeStops. Keep specific terms before their broader region
 * so, for example, a flight to Kogatende is not shown at Kilimanjaro.
 */
const routeLocations = [
  { terms: ["kilimanjaro international airport", "jro"], latitude: -3.4294, longitude: 37.0745, name: "Kilimanjaro International Airport" },
  { terms: ["arusha airport"], latitude: -3.3678, longitude: 36.6333, name: "Arusha Airport" },
  { terms: ["zanzibar international airport", "zanzibar airport", "ferry terminal"], latitude: -6.222, longitude: 39.225, name: "Zanzibar Airport" },
  { terms: ["prison island"], latitude: -6.151, longitude: 39.191, name: "Prison Island" },
  { terms: ["stone town", "forodhani"], latitude: -6.1659, longitude: 39.2026, name: "Stone Town" },
  { terms: ["menai", "safari blue", "kwale island"], latitude: -6.366, longitude: 39.232, name: "Menai Bay" },
  { terms: ["mnemba", "matemwe"], latitude: -5.817, longitude: 39.411, name: "Mnemba Island" },
  { terms: ["jozani"], latitude: -6.242, longitude: 39.407, name: "Jozani Forest" },
  { terms: ["rock restaurant", "paje"], latitude: -6.269, longitude: 39.539, name: "Paje" },
  { terms: ["nungwi"], latitude: -5.726, longitude: 39.298, name: "Nungwi" },
  { terms: ["spice farm"], latitude: -6.183, longitude: 39.266, name: "Zanzibar Spice Farm" },
  { terms: ["zanzibar beach", "beach relaxation", "beach leisure", "hotel"], latitude: -6.207, longitude: 39.438, name: "Zanzibar East Coast" },
  { terms: ["zanzibar"], latitude: -6.1659, longitude: 39.2026, name: "Zanzibar" },
  { terms: ["rubondo"], latitude: -2.315, longitude: 31.832, name: "Rubondo Island National Park" },
  { terms: ["mahale"], latitude: -6.27, longitude: 29.73, name: "Mahale Mountains National Park" },
  { terms: ["kogatende", "lamai", "northern serengeti", "mara river"], latitude: -1.814, longitude: 34.808, name: "Northern Serengeti" },
  { terms: ["grumeti", "sasakwa", "western serengeti"], latitude: -2.02, longitude: 34.78, name: "Western Serengeti" },
  { terms: ["mwiba", "southern serengeti", "hadzabe", "datoga"], latitude: -3.014, longitude: 34.838, name: "Southern Serengeti" },
  { terms: ["seronera", "central serengeti"], latitude: -2.434, longitude: 34.832, name: "Central Serengeti" },
  { terms: ["serengeti"], latitude: -2.333, longitude: 34.833, name: "Serengeti National Park" },
  { terms: ["tarangire"], latitude: -3.835, longitude: 36.0, name: "Tarangire National Park" },
  { terms: ["ngorongoro", "crater"], latitude: -3.2, longitude: 35.5, name: "Ngorongoro Conservation Area" },
  { terms: ["lake manyara", "manyara"], latitude: -3.583, longitude: 35.85, name: "Lake Manyara National Park" },
  { terms: ["lake eyasi", "eyasi"], latitude: -3.05, longitude: 35.03, name: "Lake Eyasi" },
  { terms: ["lake natron", "natron"], latitude: -2.42, longitude: 36.0, name: "Lake Natron" },
  { terms: ["oldonyo lengai"], latitude: -2.763, longitude: 35.914, name: "Ol Doinyo Lengai" },
  { terms: ["mto wa mbu"], latitude: -3.35, longitude: 35.85, name: "Mto wa Mbu" },
  { terms: ["moshi"], latitude: -3.3349, longitude: 37.3404, name: "Moshi" },
  { terms: ["west kilimanjaro", "western kilimanjaro", "moru pit", "kambi ya tembo"], latitude: -3.085, longitude: 36.987, name: "West Kilimanjaro" },
  { terms: ["marangu"], latitude: -3.279, longitude: 37.521, name: "Marangu Gate" },
  { terms: ["machame camp"], latitude: -3.185, longitude: 37.28, name: "Machame Camp" },
  { terms: ["machame"], latitude: -3.211, longitude: 37.239, name: "Machame Gate" },
  { terms: ["lemosho"], latitude: -3.237, longitude: 37.232, name: "Lemosho Gate" },
  { terms: ["rongai"], latitude: -3.112, longitude: 37.602, name: "Rongai Gate" },
  { terms: ["shira"], latitude: -3.087, longitude: 37.292, name: "Shira Plateau" },
  { terms: ["barranco"], latitude: -3.107, longitude: 37.343, name: "Barranco Camp" },
  { terms: ["karanga"], latitude: -3.105, longitude: 37.363, name: "Karanga Camp" },
  { terms: ["barafu"], latitude: -3.117, longitude: 37.374, name: "Barafu Camp" },
  { terms: ["uhuru"], latitude: -3.0674, longitude: 37.3556, name: "Uhuru Peak" },
  { terms: ["mweka"], latitude: -3.214, longitude: 37.366, name: "Mweka Gate" },
  { terms: ["horombo"], latitude: -3.133, longitude: 37.442, name: "Horombo Hut" },
  { terms: ["kibo hut"], latitude: -3.084, longitude: 37.445, name: "Kibo Hut" },
  { terms: ["kilimanjaro"], latitude: -3.067, longitude: 37.35, name: "Mount Kilimanjaro" },
  { terms: ["mikumi"], latitude: -7.405, longitude: 37.08, name: "Mikumi National Park" },
  { terms: ["nyerere", "selous"], latitude: -7.75, longitude: 38.15, name: "Nyerere National Park" },
  { terms: ["dar es salaam"], latitude: -6.7924, longitude: 39.2083, name: "Dar es Salaam" },
  { terms: ["arusha"], latitude: -3.3869, longitude: 36.683, name: "Arusha" },
] as const;

function routeStopLocation(title: string) {
  const normalizedTitle = title.toLowerCase();
  return routeLocations.find((location) => location.terms.some((term) => normalizedTitle.includes(term)));
}

export function createFallbackRouteStops(itinerary: TripDetail["itinerary"]): RouteStop[] {
  return itinerary.map((day, index) => {
    // Itinerary headings commonly use “A to B”; B is the overnight or next
    // destination, so it should win over the departure point when both exist.
    const destinationTitle = day.title.split(/\bto\b/i).at(-1)?.trim() || day.title;
    const headingLocation = routeStopLocation(destinationTitle);
    const contextLocation = routeStopLocation([day.title, ...day.activities, day.accommodation].join(" "));
    const detailedLocation = contextLocation ?? routeStopLocation(day.description);
    const genericHeading = headingLocation?.name === "Mount Kilimanjaro"
      || headingLocation?.name === "Zanzibar"
      || headingLocation?.name === "Serengeti National Park";
    const specificGenericLocation = genericHeading
      ? routeStopLocation([day.title, ...day.activities, day.accommodation, day.description].join(" "))
      : undefined;
    const location = (genericHeading ? specificGenericLocation : headingLocation)
      ?? detailedLocation
      ?? routeLocations.find((candidate) => candidate.name === "Arusha")!;

    return {
      id: day.key || `day-${day.dayNumber}-${index + 1}`,
      name: location.name,
      dayLabel: `Day ${day.dayNumber}`,
      description: day.description,
      accommodation: day.accommodation,
      activityImage: day.activityImage,
      latitude: location.latitude,
      longitude: location.longitude,
      markerLabel: String(index + 1),
    };
  });
}

function dayNumberFromLabel(label: string) {
  return Number.parseInt(label.match(/\d+/)?.[0] || "", 10) || null;
}

/** Pair editor-created route stops with itinerary metadata without changing the CMS shape. */
function attachItineraryDetails(stops: RouteStop[], itinerary: TripDetail["itinerary"]): RouteStop[] {
  return stops.map((stop, index) => {
    const day = itinerary.find((item) => item.dayNumber === dayNumberFromLabel(stop.dayLabel)) ?? itinerary[index];
    if (!day) return stop;

    return {
      ...stop,
      dayLabel: `Day ${day.dayNumber}`,
      description: stop.description || day.description,
      accommodation: stop.accommodation || day.accommodation,
      activityImage: stop.activityImage || day.activityImage,
      markerLabel: stop.markerLabel || String(day.dayNumber),
    };
  });
}

function normalizeRouteStops(stops: RouteStop[] | null | undefined): RouteStop[] {
  if (!Array.isArray(stops)) return [];

  return stops
    .filter((stop) =>
      Boolean(stop?.id && stop.name && stop.dayLabel)
      && Number.isFinite(stop.latitude)
      && Number.isFinite(stop.longitude)
    )
    .map((stop, index) => ({
      ...stop,
      id: stop.id || `route-stop-${index + 1}`,
      markerLabel: stop.markerLabel || String(index + 1),
    }));
}

function normalizeTripCategory(title: string, category?: string | null): string {
  const reassignedCategory = categoryReassignmentsByTitle[title.trim()];
  if (reassignedCategory) return reassignedCategory;

  const trimmedCategory = category?.trim();
  if (!trimmedCategory) return "Wildlife Safari";

  return legacyCategoryNames[trimmedCategory] ?? trimmedCategory;
}

export function isActiveTripCategory(category: string) {
  return activeTripCategories.has(category);
}

function normalizeTripCard(trip: SanityTripCard): TripCard {
  const tripType = normalizeTripCategory(trip.title, trip.tripType);
  const publishedPrice = typeof trip.priceValue === "number" && trip.priceValue > 0
    ? trip.priceValue
    : null;

  return {
    ...trip,
    tripType,
    image: optimizedSanityImageUrl(trip.image, cardImageWidth) || '/assets/figma/itinerary-1.jpg',
    imageAlt: trip.imageAlt || trip.title,
    price: publishedPrice
      ? `from $${publishedPrice.toLocaleString('en-US')} USD per person`
      : "Price on request",
  };
}

function normalizeTripCards(trips: SanityTripCard[]): TripCard[] {
  // TODO: Confirm whether to keep, reassign, or remove Kilimanjaro trips
  return trips.map(normalizeTripCard).filter((trip) => isActiveTripCategory(trip.tripType));
}

export async function getTripCards(): Promise<TripCard[]> {
  const trips = await client.fetch<SanityTripCard[]>(`
    *[_type == "trip"] | order(priceFrom asc) {
      "slug": slug.current,
      title,
      "duration": duration,
      "route": destinations,
      "season": bestSeason,
      "tripType": category,
      "priceValue": priceFrom,
      "image": heroImage.asset->url,
      "imageAlt": heroImage.alt
    }
  `)
  return normalizeTripCards(trips)
}

export async function getRecentTrips(limit = 6): Promise<TripCard[]> {
  const fetchLimit = Math.max(limit * 3, 18);
  const trips = await client.fetch<SanityTripCard[]>(`
    *[_type == "trip"] | order(_createdAt desc) [0...$fetchLimit] {
      "slug": slug.current,
      title,
      "duration": duration,
      "route": destinations,
      "season": bestSeason,
      "tripType": category,
      "priceValue": priceFrom,
      "image": heroImage.asset->url,
      "imageAlt": heroImage.alt
    }
  `, { fetchLimit })
  return normalizeTripCards(trips).slice(0, limit)
}

export async function getSimilarTrips(slug: string, category: string, limit = 3): Promise<TripCard[]> {
  const trips = await client.fetch<SanityTripCard[]>(`
    *[_type == "trip" && slug.current != $slug] | order(_createdAt desc) [0...80] {
      "slug": slug.current,
      title,
      "duration": duration,
      "route": destinations,
      "season": bestSeason,
      "tripType": category,
      "priceValue": priceFrom,
      "image": heroImage.asset->url,
      "imageAlt": heroImage.alt
    }
  `, { slug })
  return trips
    .map(normalizeTripCard)
    .filter((trip) => trip.tripType === category && isActiveTripCategory(trip.tripType))
    .slice(0, limit)
}

export async function getTripBySlug(slug: string): Promise<TripDetail | null> {
  const [trip, accommodationImageGroups] = await Promise.all([
    client.fetch<(Omit<TripDetail, "price"> & { heroImage?: string | null; tripType?: string | null; category?: string | null }) | null>(`
      *[_type == "trip" && slug.current == $slug][0] {
        "slug": slug.current,
        title,
        "duration": duration,
        "route": destinations,
        "season": bestSeason,
        "tripType": category,
        "category": category,
        "priceValue": priceFrom,
        "heroImage": heroImage.asset->url,
        "mapImage": mapImage.asset->url,
        "gallery": gallery[]{ "url": asset->url, "alt": alt },
        "routeStops": routeStops[]{
          "id": coalesce(id, _key),
          name,
          dayLabel,
          description,
          latitude,
          longitude,
          href,
          markerLabel
        },
        shortDescription,
        "overviewText": pt::text(overviewText),
        targetAudience,
        featuredReviewQuote,
        tourForMeDescription,
        itinerary[]{
          "key": _key,
          dayNumber,
          title,
          "description": pt::text(description),
          activities[],
          meals[],
          "activityImage": select(
            defined(activityImage.asset) => {
              "url": activityImage.asset->url,
              "alt": coalesce(activityImage.alt, title)
            }
          ),
          "accommodation": accommodation.name,
          "accommodationImage": select(
            defined(accommodation.image.asset) => {
              "url": accommodation.image.asset->url,
              "alt": coalesce(accommodation.image.alt, accommodation.name)
            }
          )
        },
        included,
        notIncluded,
        faqs[]{ question, "answer": pt::text(answer) },
        reviews[]{ quote, authorName, authorDetails },
        pricingTiers,
        bestTimeSeasons,
        reviewScore,
        reviewCount,
        popularityRank,
        totalTravellers,
        physicalRating,
        minAge,
        isFeatured,
      }
    `, { slug }),
    client.fetch<{ images?: AccommodationImage[] }[]>(`
      *[_type == "trip"] {
        "images": itinerary[defined(accommodation.image.asset)] {
          "name": accommodation.name,
          "url": accommodation.image.asset->url,
          "alt": coalesce(accommodation.image.alt, accommodation.name)
        }
      }
    `),
  ])
  if (!trip) return null
  const category = normalizeTripCategory(trip.title, trip.category || trip.tripType);
  const accommodationImages = accommodationImageGroups.flatMap((group) => group.images || []);
  const sourceItinerary = trip.itinerary || [];
  const itinerary = sourceItinerary.map((day, index) => {
    const ownAccommodationImage = day.accommodationImage?.url ? day.accommodationImage : null;
    const matchedAccommodationImage = ownAccommodationImage
      ? null
      : findAccommodationImage(day.accommodation, accommodationImages);
    const activities = Array.isArray(day.activities) && day.activities.some(Boolean)
      ? day.activities.filter(Boolean)
      : [day.title];
    const meals = Array.isArray(day.meals) && day.meals.some(Boolean)
      ? day.meals.filter(Boolean)
      : fallbackMealsForDay(day.title, index, sourceItinerary.length);

    return {
      ...day,
      activities,
      meals,
      activityImage: day.activityImage?.url
        ? { ...day.activityImage, url: optimizedSanityImageUrl(day.activityImage.url) || day.activityImage.url }
        : null,
      accommodationImage: ownAccommodationImage
        ? { ...ownAccommodationImage, url: optimizedSanityImageUrl(ownAccommodationImage.url) || ownAccommodationImage.url }
        : matchedAccommodationImage
          ? {
              url: optimizedSanityImageUrl(matchedAccommodationImage.url) || matchedAccommodationImage.url,
              alt: matchedAccommodationImage.alt || day.accommodation,
            }
          : null,
    };
  });
  const editorRouteStops = normalizeRouteStops(trip.routeStops);
  // A map marker is deliberately created for every itinerary day. Explicit
  // CMS coordinates take precedence; the location resolver only fills older
  // trips that predate routeStops.
  const generatedRouteStops = createFallbackRouteStops(itinerary);
  const routeStops = attachItineraryDetails(
    generatedRouteStops.map((generatedStop, index) => {
      const editorStop = editorRouteStops[index];
      return editorStop ? { ...generatedStop, ...editorStop } : generatedStop;
    }),
    itinerary,
  );

  return {
    ...trip,
    tripType: category,
    category,
    itinerary,
    routeStops,
    heroImage: optimizedSanityImageUrl(trip.heroImage) || '/assets/trips/trip-hero-zebras.png',
    mapImage: optimizedSanityImageUrl(trip.mapImage, 1600),
    gallery: (trip.gallery || []).map((image) => ({
      ...image,
      url: optimizedSanityImageUrl(image.url) || image.url,
    })),
    price: typeof trip.priceValue === "number" && trip.priceValue > 0
      ? `from $${trip.priceValue.toLocaleString('en-US')} USD per person`
      : "Price on request",
  }
}

// Fallback static data
export const sharedTripSlug = "great-migration-classic"

export const galleryImages = [
  { src: "/assets/trips/trip-hero-zebras.png", alt: "Zebras grazing in Serengeti during a Tanzania safari" },
  { src: "/assets/figma/itinerary-2.jpg", alt: "Tanzania wilderness road and plains" },
  { src: "/assets/figma/itinerary-3.jpg", alt: "Safari vehicle in the grass" },
  { src: "/assets/figma/itinerary-5.jpg", alt: "Zanzibar turquoise coastline" }
]

export const tripCards: TripCard[] = [
  { slug: sharedTripSlug, title: "The Great Migration Classic", duration: "7 nights", route: "Serengeti + Ngorongoro", season: "July-October", tripType: "Wildlife Safari", priceValue: 1459, price: "from $1,459 USD per person", image: "/assets/figma/itinerary-1.jpg", imageAlt: "Tanzania safari itinerary preview 1" },
  { slug: sharedTripSlug, title: "Northern Circuit Safari", duration: "5 nights", route: "Tarangire + Ngorongoro", season: "June-October", tripType: "Wildlife Safari", priceValue: 1890, price: "from $1,890 USD per person", image: "/assets/figma/itinerary-2.jpg", imageAlt: "Tanzania safari itinerary preview 2" },
  { slug: sharedTripSlug, title: "Serengeti Fly-in Safari", duration: "4 nights", route: "Serengeti + Arusha", season: "All seasons", tripType: "Luxury Safari", priceValue: 2890, price: "from $2,890 USD per person", image: "/assets/figma/itinerary-3.jpg", imageAlt: "Tanzania safari itinerary preview 3" },
]
