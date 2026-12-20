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
  { value: "Moto Morini", label: "Moto Morini" },
  { value: "QJ Motor", label: "QJ Motor" },
];

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000")
  .trim()
  .replace(/\/+$/, "");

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
 * Build the exact JSON payload expected by the BikeDex ML backend (`POST /api/recommend`).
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
    preferred_brands: Array.isArray(formData.preferred_brands)
      ? formData.preferred_brands
      : [],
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
    top_n: 6,
  };
}

/**
 * Normalize an API recommendation object so UI fields stay consistent.
 */
function normalizeBikeResult(bike, idx) {
  const ownership = normalizeOwnershipDifficulty(bike.ownership_difficulty);
  const matchScore = Number(Number(bike.match_score ?? 0).toFixed(1));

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
    price_segment: bike.price_segment || "",
    riding_posture: bike.riding_posture || "Upright",
    ownership_difficulty: ownership.score,
    ownership_difficulty_label: ownership.label,
    match_score: matchScore,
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
 * Fetch real ML recommendations from `${VITE_API_URL || 'http://127.0.0.1:8000'}/api/recommend`.
 * Throws a descriptive Error if the backend cannot be reached or returns an error status.
 */
export async function fetchRecommendations(payload, { timeoutMs = 10000 } = {}) {
  const endpoint = `${API_BASE_URL}/api/recommend`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err?.name === "AbortError") {
      throw new Error(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s while contacting ${endpoint}. Please ensure the BikeDex API server is running and try again.`,
        { cause: err }
      );
    }
    throw new Error(
      `Unable to reach the BikeDex recommendation server at ${endpoint}. Start the FastAPI backend and click Retry.`,
      { cause: err }
    );
  }

  clearTimeout(timer);

  if (!response.ok) {
    let detail = `Server returned status ${response.status}.`;
    try {
      const errBody = await response.json();
      if (errBody?.detail) {
        detail = typeof errBody.detail === "string" ? errBody.detail : detail;
      }
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(detail);
  }

  const data = await response.json();
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data?.results)
      ? data.results
      : Array.isArray(data?.recommendations)
        ? data.recommendations
        : [];

  return {
    results: rawList.map(normalizeBikeResult),
    message: !Array.isArray(data) && typeof data?.message === "string" ? data.message : "",
    source: "api",
    payload,
  };
}

/**
 * Fetch all bikes from `GET /api/bikes` for fast client-side caching.
 */
export async function fetchAllBikes({ timeoutMs = 10000 } = {}) {
  const endpoint = `${API_BASE_URL}/api/bikes`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(endpoint, { signal: controller.signal });
  } catch (err) {
    clearTimeout(timer);
    throw new Error(
      `Unable to reach ${endpoint}. Ensure the BikeDex FastAPI backend is running.`,
      { cause: err }
    );
  }
  clearTimeout(timer);

  if (!response.ok) {
    throw new Error(`Server returned status ${response.status} from ${endpoint}.`);
  }

  const data = await response.json();
  return {
    bikes: Array.isArray(data) ? data : Array.isArray(data?.bikes) ? data.bikes : [],
    source: data?.source || "supabase",
  };
}

/**
 * Search unique matching brand names via `GET /api/bikes/brands?q=`.
 */
export async function fetchBrands(query = "", { signal } = {}) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  const endpoint = `${API_BASE_URL}/api/bikes/brands${params.toString() ? `?${params}` : ""}`;

  let response;
  try {
    response = await fetch(endpoint, { signal });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error(
      `Unable to load brands from ${endpoint}. Start the FastAPI backend and retry.`,
      { cause: err }
    );
  }

  if (!response.ok) {
    throw new Error(`Server returned status ${response.status} while searching brands.`);
  }

  const data = await response.json();
  return {
    brands: Array.isArray(data) ? data : Array.isArray(data?.brands) ? data.brands : [],
    source: data?.source || "supabase",
  };
}

/**
 * Search matching models via `GET /api/bikes/models?brand=&q=`.
 */
export async function fetchModels(brand = "", query = "", { signal } = {}) {
  const params = new URLSearchParams();
  if (brand.trim()) params.set("brand", brand.trim());
  if (query.trim()) params.set("q", query.trim());
  const endpoint = `${API_BASE_URL}/api/bikes/models${params.toString() ? `?${params}` : ""}`;

  let response;
  try {
    response = await fetch(endpoint, { signal });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error(
      `Unable to load models from ${endpoint}. Start the FastAPI backend and retry.`,
      { cause: err }
    );
  }

  if (!response.ok) {
    throw new Error(`Server returned status ${response.status} while searching models.`);
  }

  const data = await response.json();
  return {
    models: Array.isArray(data) ? data : Array.isArray(data?.models) ? data.models : [],
    source: data?.source || "supabase",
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
