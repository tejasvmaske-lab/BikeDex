import bikeDatasetCsv from "../assets/final_BikeDex_dataset.csv?raw";

export const POSTURE_OPTIONS = [
  {
    value: "Upright",
    title: "Upright",
    subtitle: "Neutral spine, easy city visibility & control",
    icon: "🧍",
  },
  {
    value: "Relaxed",
    title: "Relaxed",
    subtitle: "Laid-back cruiser ergonomics & low seat feel",
    icon: "🛋️",
  },
  {
    value: "Aggressive",
    title: "Aggressive",
    subtitle: "Committed lean, sharp feedback & sporty tuck",
    icon: "⚡",
  },
  {
    value: "Touring",
    title: "Touring",
    subtitle: "All-day saddle comfort & wind-friendly stance",
    icon: "🛣️",
  },
  {
    value: "Adventure",
    title: "Adventure",
    subtitle: "Tall command view, wide bars & stand-up poise",
    icon: "🏔️",
  },
];

export const CATEGORY_OPTIONS = [
  { value: "Any", label: "Any", hint: "Open to all styles" },
  { value: "Commuter", label: "Commuter", hint: "Frugal daily rides" },
  { value: "Street", label: "Street", hint: "Agile naked bikes" },
  { value: "Sports", label: "Sports", hint: "Faired & fast" },
  { value: "Cruiser", label: "Cruiser", hint: "Low-slung comfort" },
  { value: "Adventure", label: "Adventure", hint: "Roads & trails" },
  { value: "Scrambler", label: "Scrambler", hint: "Retro dual-purpose" },
  { value: "Cafe Racer", label: "Cafe Racer", hint: "Classic sport vibe" },
  { value: "Super", label: "Super", hint: "Flagship machines" },
  { value: "Tourer", label: "Tourer", hint: "Built for miles" },
];

export const INDIAN_BRANDS = [
  { value: "Royal Enfield", label: "Royal Enfield" },
  { value: "Honda", label: "Honda" },
  { value: "TVS", label: "TVS" },
  { value: "Bajaj", label: "Bajaj" },
  { value: "Hero", label: "Hero" },
  { value: "Yamaha", label: "Yamaha" },
  { value: "KTM", label: "KTM" },
  { value: "Suzuki", label: "Suzuki" },
  { value: "Triumph", label: "Triumph" },
  { value: "Jawa", label: "Jawa" },
  { value: "Yezdi", label: "Yezdi" },
  { value: "BMW", label: "BMW" },
  { value: "Kawasaki", label: "Kawasaki" },
  { value: "Husqvarna", label: "Husqvarna" },
  { value: "Harley-Davidson", label: "Harley-Davidson" },
  { value: "Aprilia", label: "Aprilia" },
  { value: "Ducati", label: "Ducati" },
  { value: "Benelli", label: "Benelli" },
  { value: "BSA", label: "BSA" },
  { value: "Indian", label: "Indian" },
  { value: "Keeway", label: "Keeway" },
  { value: "Zontes", label: "Zontes" },
  { value: "Brixton Motorcycles", label: "Brixton Motorcycles" },
  { value: "Moto Guzzi", label: "Moto Guzzi" },
  { value: "Moto", label: "Moto Morini" },
  { value: "QJ", label: "QJ Motor" },
];

const CATEGORY_ALIAS_MAP = {
  street: ["street", "street bike"],
  sports: ["sports", "sports bike", "sport", "sport bike"],
  super: ["super", "super bike", "superbike"],
  commuter: ["commuter"],
  cruiser: ["cruiser"],
  adventure: ["adventure"],
  scrambler: ["scrambler"],
  "cafe racer": ["cafe racer"],
  tourer: ["tourer"],
};

const OWNERSHIP_TEXT_TO_SCORE = {
  easy: 2,
  medium: 5,
  hard: 8,
};

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

/**
 * Format an INR amount cleanly using Indian numbering (e.g., ₹1,60,000).
 */
export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "₹—";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

/**
 * Normalize ownership difficulty to a numeric 1–10 scale and readable label.
 */
export function normalizeOwnershipDifficulty(rawValue) {
  if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
    const score = Math.min(10, Math.max(1, Math.round(rawValue)));
    const label = score <= 3 ? "Easy" : score <= 6 ? "Moderate" : "Enthusiast";
    return { score, label };
  }

  const text = String(rawValue || "").trim().toLowerCase();
  const numeric = Number(text);
  if (text !== "" && Number.isFinite(numeric)) {
    return normalizeOwnershipDifficulty(numeric);
  }

  if (text === "easy") return { score: 2, label: "Easy" };
  if (text === "medium") return { score: 5, label: "Moderate" };
  if (text === "hard") return { score: 8, label: "Enthusiast" };

  return { score: 5, label: "Moderate" };
}

/**
 * Build the exact JSON payload expected by the BikeDex ML backend (`recommend_bikes_v2`).
 */
export function buildRecommendationPayload(formData) {
  const preferredCategory =
    !formData.preferred_category || formData.preferred_category === "Any"
      ? null
      : formData.preferred_category;

  return {
    max_budget: Number(formData.budget_inr) || 160000,
    rider_height_cm: Number(formData.rider_height_cm) || 170,
    preferred_category: preferredCategory,
    target_profile: {
      city_score: Number(formData.priorities?.city_score ?? 7),
      highway_score: Number(formData.priorities?.highway_score ?? 6),
      touring_score: Number(formData.priorities?.touring_score ?? 5),
      offroad_score: Number(formData.priorities?.offroad_score ?? 3),
      beginner_friendly: Number(formData.priorities?.beginner_friendly ?? 8),
      maintenance_score: Number(formData.maintenance_score ?? 8),
      pillion_comfort_score: Number(formData.priorities?.pillion_comfort_score ?? 6),
      ownership_difficulty: Number(formData.ownership_difficulty ?? 3),
    },
    preferred_brands: Array.isArray(formData.preferred_brands)
      ? formData.preferred_brands
      : [],
    top_n: 6,
  };
}

/**
 * Parse a single CSV line safely (handles quoted fields).
 */
function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

let cachedDataset = null;

function getLocalDataset() {
  if (cachedDataset) return cachedDataset;

  const lines = bikeDatasetCsv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    cachedDataset = [];
    return cachedDataset;
  }

  const headers = parseCsvLine(lines[0]);

  cachedDataset = lines.slice(1).map((line, index) => {
    const values = parseCsvLine(line);
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] ?? "";
    });

    const ownershipText = String(row.ownership_difficulty || "Medium").toLowerCase();
    const ownershipNumeric = OWNERSHIP_TEXT_TO_SCORE[ownershipText] ?? 5;

    return {
      id: `${row.brand}-${row.model}-${index}`.toLowerCase().replace(/\s+/g, "-"),
      brand: row.brand,
      model: row.model,
      category: row.category,
      price_inr: Number(row.price_inr) || 0,
      seat_height_mm: Number(row.seat_height_mm) || 0,
      weight_kg: Number(row.weight_kg) || 0,
      ground_clearance_mm: Number(row.ground_clearance_mm) || 0,
      fuel_tank_l: Number(row.fuel_tank_l) || 0,
      engine_cc: Number(row.engine_cc) || 0,
      power_bhp: Number(row.power_bhp) || 0,
      torque_nm: Number(row.torque_nm) || 0,
      top_speed_kmph: Number(row.top_speed_kmph) || 0,
      mileage_kmpl: Number(row.mileage_kmpl) || 0,
      riding_posture: row.riding_posture || "Upright",
      beginner_friendly: Number(row.beginner_friendly) || 5,
      city_score: Number(row.city_score) || 5,
      highway_score: Number(row.highway_score) || 5,
      touring_score: Number(row.touring_score) || 5,
      offroad_score: Number(row.offroad_score) || 5,
      pillion_comfort_score: Number(row.pillion_comfort_score) || 5,
      maintenance_score: Number(row.maintenance_score) || 5,
      ownership_difficulty: ownershipNumeric,
      ownership_difficulty_label: row.ownership_difficulty || "Medium",
      effective_seat_height_score: Number(row.effective_seat_height_score) || 7,
      recommended_min_height_cm: Number(row.recommended_min_height_cm) || 160,
      price_segment: row.price_segment || "",
      overall_score: Number(row.overall_score) || 7,
    };
  });

  return cachedDataset;
}

function categoryMatches(bikeCategory, preferredCategory) {
  if (!preferredCategory || preferredCategory === "Any") return true;
  const bikeNorm = String(bikeCategory || "").trim().toLowerCase();
  const prefNorm = String(preferredCategory).trim().toLowerCase();
  if (bikeNorm === prefNorm) return true;
  const aliases = CATEGORY_ALIAS_MAP[prefNorm] || [prefNorm];
  return aliases.includes(bikeNorm);
}

/**
 * Local cosine-similarity + weighted distance fallback recommender
 * powered by `src/assets/final_BikeDex_dataset.csv` when VITE_API_URL is unset or offline.
 */
export function computeLocalRecommendations(payload, ridingPosture = null) {
  const dataset = getLocalDataset();
  const maxBudget = Number(payload.max_budget) || 160000;
  const riderHeight = Number(payload.rider_height_cm) || 170;
  const preferredCategory = payload.preferred_category;
  const preferredBrands = (payload.preferred_brands || []).map((b) =>
    String(b).trim().toLowerCase()
  );
  const topN = Number(payload.top_n) || 6;
  const target = payload.target_profile || {};

  // Strict filters matching the ML backend contract
  const candidates = dataset.filter((bike) => {
    if (bike.price_inr > maxBudget) return false;
    if (riderHeight < bike.recommended_min_height_cm - 2) return false;
    if (!categoryMatches(bike.category, preferredCategory)) return false;
    if (
      preferredBrands.length > 0 &&
      !preferredBrands.includes(bike.brand.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const keys = [
    { key: "city_score", weight: 1.2 },
    { key: "highway_score", weight: 1.1 },
    { key: "touring_score", weight: 1.0 },
    { key: "offroad_score", weight: 1.0 },
    { key: "beginner_friendly", weight: 1.1 },
    { key: "maintenance_score", weight: 1.0 },
    { key: "pillion_comfort_score", weight: 0.9 },
    { key: "ownership_difficulty", weight: 0.9 },
  ];

  const scored = candidates.map((bike) => {
    let dot = 0;
    let magBike = 0;
    let magTarget = 0;
    let absDiffSum = 0;
    let totalWeight = 0;

    for (const { key, weight } of keys) {
      const bVal = Number(bike[key] ?? 5);
      const tVal = Number(target[key] ?? 5);
      dot += weight * bVal * tVal;
      magBike += weight * bVal * bVal;
      magTarget += weight * tVal * tVal;
      absDiffSum += weight * Math.abs(bVal - tVal);
      totalWeight += weight;
    }

    const cosine =
      magBike > 0 && magTarget > 0 ? dot / (Math.sqrt(magBike) * Math.sqrt(magTarget)) : 0;
    const proximity = Math.max(0, 1 - absDiffSum / (totalWeight * 9));
    let rawScore = cosine * 0.62 + proximity * 0.38;

    // Gentle posture affinity boost if rider explicitly picked a posture
    if (
      ridingPosture &&
      String(bike.riding_posture).toLowerCase() === String(ridingPosture).toLowerCase()
    ) {
      rawScore += 0.03;
    }

    const matchScore = Math.min(99.4, Math.max(62.0, rawScore * 100));

    // Blend a nuanced 1-decimal overall score (dataset CSV stores integer overall_score)
    const compositeOverall =
      (bike.city_score +
        bike.highway_score +
        bike.touring_score +
        bike.offroad_score +
        bike.beginner_friendly +
        bike.maintenance_score +
        bike.pillion_comfort_score) /
      7;
    const refinedOverall = Number(
      Math.min(9.9, Math.max(5.0, bike.overall_score * 0.55 + compositeOverall * 0.45)).toFixed(1)
    );

    return {
      ...bike,
      match_score: Number(matchScore.toFixed(1)),
      overall_score: refinedOverall,
    };
  });

  scored.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    return b.overall_score - a.overall_score;
  });

  return scored.slice(0, topN);
}

/**
 * Normalize an API recommendation object so UI fields stay consistent.
 */
function normalizeBikeResult(bike, idx) {
  const ownership = normalizeOwnershipDifficulty(bike.ownership_difficulty);
  const rawMatch = Number(bike.match_score ?? 0);
  const matchScore = rawMatch <= 1 && rawMatch > 0 ? rawMatch * 100 : rawMatch;

  return {
    id:
      bike.id ||
      `${bike.brand || "bike"}-${bike.model || idx}`.toLowerCase().replace(/\s+/g, "-"),
    brand: bike.brand || "Unknown",
    model: bike.model || "Model",
    category: bike.category || "Motorcycle",
    price_inr: Number(bike.price_inr) || 0,
    seat_height_mm: Number(bike.seat_height_mm) || 0,
    recommended_min_height_cm: Number(bike.recommended_min_height_cm) || 0,
    riding_posture: bike.riding_posture || "Upright",
    ownership_difficulty: ownership.score,
    ownership_difficulty_label: ownership.label,
    match_score: Number(matchScore.toFixed(1)),
    overall_score: Number(Number(bike.overall_score ?? 0).toFixed(1)),
    city_score: Number(bike.city_score ?? 0),
    highway_score: Number(bike.highway_score ?? 0),
    touring_score: Number(bike.touring_score ?? 0),
    offroad_score: Number(bike.offroad_score ?? 0),
    beginner_friendly: Number(bike.beginner_friendly ?? 0),
    maintenance_score: Number(bike.maintenance_score ?? 0),
    pillion_comfort_score: Number(bike.pillion_comfort_score ?? 0),
    engine_cc: Number(bike.engine_cc ?? 0),
    power_bhp: Number(bike.power_bhp ?? 0),
    torque_nm: Number(bike.torque_nm ?? 0),
    mileage_kmpl: Number(bike.mileage_kmpl ?? 0),
    weight_kg: Number(bike.weight_kg ?? 0),
    ground_clearance_mm: Number(bike.ground_clearance_mm ?? 0),
    fuel_tank_l: Number(bike.fuel_tank_l ?? 0),
  };
}

/**
 * Fetch recommendations from `${VITE_API_URL}/recommend` when configured,
 * falling back seamlessly to the local 293-bike BikeDex dataset when offline or unset.
 */
export async function fetchRecommendations(
  payload,
  { ridingPosture = null, timeoutMs = 6000, useFallbackOnError = true } = {}
) {
  if (API_BASE_URL) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${API_BASE_URL}/recommend`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const data = await response.json();
      const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data?.recommendations)
          ? data.recommendations
          : Array.isArray(data?.results)
            ? data.results
            : [];

      return {
        results: rawList.map(normalizeBikeResult),
        source: "api",
        payload,
      };
    } catch (error) {
      clearTimeout(timer);
      if (!useFallbackOnError) {
        throw error;
      }
      console.warn("BikeDex API unavailable, using local dataset fallback:", error.message);
    }
  }

  const localResults = computeLocalRecommendations(payload, ridingPosture);
  return {
    results: localResults,
    source: "local",
    payload,
  };
}

/**
 * Create a relaxed version of the current filter state for empty-state recovery.
 */
export function buildRelaxedFormData(formData) {
  const bumpedBudget = Math.min(
    2000000,
    Math.round(Math.max(Number(formData.budget_inr) * 1.45, 220000) / 10000) * 10000
  );

  return {
    ...formData,
    budget_inr: bumpedBudget,
    preferred_category: "Any",
    preferred_brands: [],
  };
}

