import os
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

# Load backend/.env explicitly so env vars work regardless of cwd
load_dotenv(BASE_DIR / ".env")
load_dotenv(ROOT_DIR / ".env")

try:
    from supabase import Client, create_client
except ImportError:
    Client = None  # type: ignore
    create_client = None  # type: ignore

MODEL_CANDIDATE_PATHS = [
    Path(os.getenv("MODEL_PATH")) if os.getenv("MODEL_PATH") else None,
    BASE_DIR / "bikedex_model_bundle.pkl",
    ROOT_DIR / "bikedex_model_bundle.pkl",
    ROOT_DIR / "src" / "services" / "bikedex_model_bundle.pkl",
]

SCORE_FIELDS = [
    "city_score",
    "highway_score",
    "touring_score",
    "offroad_score",
    "beginner_friendly",
    "maintenance_score",
    "ownership_difficulty",
    "pillion_comfort_score",
    "overall_score",
]

BIKE_CACHE_TTL_SECONDS = 300


def resolve_model_path() -> Path:
    for path in MODEL_CANDIDATE_PATHS:
        if path and path.is_file():
            return path
    checked = [str(p) for p in MODEL_CANDIDATE_PATHS if p]
    raise FileNotFoundError(
        f"Could not locate bikedex_model_bundle.pkl. Checked: {', '.join(checked)}"
    )


def load_bundle() -> dict:
    model_path = resolve_model_path()
    bundle = joblib.load(model_path)

    required_keys = {"scaler", "feature_cols", "x_scaled", "metadata_df"}
    missing = required_keys.difference(bundle.keys())
    if missing:
        raise KeyError(
            f"Model bundle at {model_path} is missing required keys: {sorted(missing)}"
        )

    metadata_df = bundle["metadata_df"].reset_index(drop=True)
    x_scaled = np.asarray(bundle["x_scaled"], dtype=np.float64)
    feature_cols = list(bundle["feature_cols"])
    scaler = bundle["scaler"]

    if len(metadata_df) != x_scaled.shape[0]:
        raise ValueError(
            f"Row mismatch: metadata_df has {len(metadata_df)} rows while x_scaled has {x_scaled.shape[0]}."
        )

    return {
        "model_path": str(model_path),
        "scaler": scaler,
        "feature_cols": feature_cols,
        "x_scaled": x_scaled,
        "metadata_df": metadata_df,
    }


def _to_native(val):
    if val is None:
        return None
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating, float)):
        return None if np.isnan(val) else float(val)
    if pd.isna(val):
        return None
    return val


def _clean_record(row: dict) -> dict:
    return {k: _to_native(v) for k, v in row.items()}


def _build_metadata_score_lookup(metadata_df: pd.DataFrame) -> Tuple[dict, dict]:
    by_brand_model_cat: Dict[Tuple[str, str, str], dict] = {}
    by_brand_model: Dict[Tuple[str, str], dict] = {}

    for _, row in metadata_df.iterrows():
        brand = str(row.get("brand", "")).strip().lower()
        model = str(row.get("model", "")).strip().lower()
        category = str(row.get("category", "")).strip().lower()
        scores = {field: _to_native(row.get(field)) for field in SCORE_FIELDS if field in row}
        by_brand_model_cat[(brand, model, category)] = scores
        by_brand_model.setdefault((brand, model), scores)

    return by_brand_model_cat, by_brand_model


def init_supabase() -> Optional["Client"]:
    url = (os.getenv("SUPABASE_URL") or "").strip()
    key = (os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip()

    if not url or not key or create_client is None:
        return None

    try:
        client = create_client(url, key)
        print("[BikeDex API] Supabase client initialized.")
        return client
    except Exception as exc:
        print(f"[BikeDex API] Failed to initialize Supabase client: {exc}")
        return None


def _metadata_fallback_bikes() -> List[dict]:
    metadata_df: pd.DataFrame = state["metadata_df"]
    bikes: List[dict] = []
    for idx, row in metadata_df.iterrows():
        item = _clean_record(row.to_dict())
        item.setdefault("id", int(idx) + 1)
        bikes.append(item)
    return bikes


def get_catalog_bikes(force_refresh: bool = False) -> Tuple[List[dict], str]:
    """Fetch all bikes from Supabase `bikes` table with graceful fallback to metadata_df.

    If Supabase returns NULL for a score column that exists in metadata_df, fill only
    the missing score value from the matching (brand, model, category) ML bundle row.
    """
    cached = state.get("catalog_cache")
    now = time.time()
    if cached and not force_refresh and (now - cached["ts"] < BIKE_CACHE_TTL_SECONDS):
        return cached["bikes"], cached["source"]

    supabase_client = state.get("supabase")
    by_bmc = state.get("score_lookup_bmc", {})
    by_bm = state.get("score_lookup_bm", {})

    if supabase_client is not None:
        try:
            all_rows: List[dict] = []
            page_size = 1000
            start = 0

            while True:
                res = (
                    supabase_client.table("bikes")
                    .select("*")
                    .order("brand")
                    .order("model")
                    .range(start, start + page_size - 1)
                    .execute()
                )
                batch = res.data or []
                all_rows.extend(batch)
                if len(batch) < page_size:
                    break
                start += page_size

            if all_rows:
                enriched: List[dict] = []
                for row in all_rows:
                    item = _clean_record(row)
                    brand_k = str(item.get("brand") or "").strip().lower()
                    model_k = str(item.get("model") or "").strip().lower()
                    cat_k = str(item.get("category") or "").strip().lower()
                    ml_scores = by_bmc.get((brand_k, model_k, cat_k)) or by_bm.get((brand_k, model_k))

                    if ml_scores:
                        for field in SCORE_FIELDS:
                            if item.get(field) is None and ml_scores.get(field) is not None:
                                item[field] = ml_scores[field]

                    enriched.append(item)

                state["catalog_cache"] = {
                    "bikes": enriched,
                    "source": "supabase",
                    "ts": now,
                }
                return enriched, "supabase"
        except Exception as exc:
            print(f"[BikeDex API] Supabase query failed, falling back to metadata_df: {exc}")

    fallback = _metadata_fallback_bikes()
    state["catalog_cache"] = {
        "bikes": fallback,
        "source": "metadata_fallback",
        "ts": now,
    }
    return fallback, "metadata_fallback"


def _match_rank(text: str, query: str) -> Optional[int]:
    """Return sort priority (0=prefix, 1=word start, 2=substring) or None if no match."""
    norm_text = text.strip().lower()
    norm_q = query.strip().lower()
    if not norm_q:
        return 0
    if norm_text.startswith(norm_q):
        return 0
    if any(part.startswith(norm_q) for part in norm_text.split()):
        return 1
    if norm_q in norm_text:
        return 2
    return None


state: dict = {}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    loaded = load_bundle()
    state.update(loaded)
    by_bmc, by_bm = _build_metadata_score_lookup(loaded["metadata_df"])
    state["score_lookup_bmc"] = by_bmc
    state["score_lookup_bm"] = by_bm
    state["supabase"] = init_supabase()
    print(
        f"[BikeDex API] Loaded {len(loaded['metadata_df'])} bikes "
        f"({len(loaded['feature_cols'])} features) from {loaded['model_path']}"
    )
    yield
    state.clear()


app = FastAPI(
    title="BikeDex Recommendation API",
    version="1.1.0",
    description="Data-driven Indian motorcycle recommendation and comparison API.",
    lifespan=lifespan,
)

# Configure CORS for local Vite dev servers, env-provided origins, and Vercel deployments
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
extra_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(default_origins + extra_origins)),
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RecommendRequest(BaseModel):
    max_budget: Optional[float] = Field(default=None, ge=0)
    rider_height_cm: Optional[float] = Field(default=None, ge=0)
    preferred_category: Optional[str] = Field(default=None)
    preferred_brands: List[str] = Field(default_factory=list)
    target_profile: Dict[str, float] = Field(default_factory=dict)
    top_n: int = Field(default=6, ge=1, le=50)


def recommend_bikes_v2(
    max_budget: Optional[float] = None,
    rider_height_cm: Optional[float] = None,
    preferred_category: Optional[str] = None,
    preferred_brands: Optional[List[str]] = None,
    target_profile: Optional[Dict[str, float]] = None,
    top_n: int = 6,
) -> List[dict]:
    if "metadata_df" not in state:
        raise HTTPException(status_code=503, detail="Model bundle is not loaded.")

    scaler = state["scaler"]
    feature_cols: List[str] = state["feature_cols"]
    x_scaled: np.ndarray = state["x_scaled"]
    metadata_df: pd.DataFrame = state["metadata_df"]

    filtered = metadata_df.copy()

    # 1. Hard filters
    if max_budget is not None:
        filtered = filtered[filtered["price_inr"] <= max_budget]

    if rider_height_cm is not None:
        filtered = filtered[filtered["recommended_min_height_cm"] <= rider_height_cm]

    if preferred_category and str(preferred_category).strip().lower() not in {"any", "all", "null", "none", ""}:
        target_cat = str(preferred_category).strip().lower()
        filtered = filtered[filtered["category"].astype(str).str.strip().str.lower() == target_cat]

    if preferred_brands:
        clean_brands = [b.strip() for b in preferred_brands if b and b.strip()]
        if clean_brands:
            filtered = filtered[filtered["brand"].isin(clean_brands)]

    if filtered.empty:
        return []

    # 2. Active columns present in both target_profile and feature_cols
    profile = target_profile or {}
    active_cols = [col for col in profile.keys() if col in feature_cols]
    candidate_indices = filtered.index.to_numpy()

    if active_cols:
        col_indices = [feature_cols.index(col) for col in active_cols]
        candidate_matrix = x_scaled[np.ix_(candidate_indices, col_indices)]

        # Standardize target values using fitted scaler mean_ and scale_
        target_vec = np.array(
            [
                (float(profile[col]) - float(scaler.mean_[idx])) / float(scaler.scale_[idx])
                if float(scaler.scale_[idx]) != 0.0
                else 0.0
                for col, idx in zip(active_cols, col_indices)
            ],
            dtype=np.float64,
        )

        # Cosine similarity on active scaled features only
        target_norm = float(np.linalg.norm(target_vec))
        row_norms = np.linalg.norm(candidate_matrix, axis=1)

        if target_norm == 0.0:
            similarities = np.zeros(len(candidate_indices), dtype=np.float64)
        else:
            dots = candidate_matrix @ target_vec
            denom = row_norms * target_norm
            similarities = np.divide(
                dots,
                denom,
                out=np.zeros_like(dots, dtype=np.float64),
                where=denom != 0.0,
            )
    else:
        similarities = np.ones(len(candidate_indices), dtype=np.float64)

    # 3. Attach match_score, sort descending, and return top_n records
    filtered = filtered.copy()
    filtered["match_score"] = [round(float(sim) * 100.0, 1) for sim in similarities]

    sort_cols = ["match_score"]
    if "overall_score" in filtered.columns:
        sort_cols.append("overall_score")

    filtered = filtered.sort_values(by=sort_cols, ascending=False).head(top_n)

    records = filtered.to_dict(orient="records")
    return [_clean_record(row) for row in records]


@app.get("/api/health")
def health_check():
    if "metadata_df" not in state:
        raise HTTPException(status_code=503, detail="Model bundle is not loaded.")
    return {
        "status": "ok",
        "total_bikes": int(len(state["metadata_df"])),
    }


@app.post("/api/recommend")
def recommend(payload: RecommendRequest):
    results = recommend_bikes_v2(
        max_budget=payload.max_budget,
        rider_height_cm=payload.rider_height_cm,
        preferred_category=payload.preferred_category,
        preferred_brands=payload.preferred_brands,
        target_profile=payload.target_profile,
        top_n=payload.top_n,
    )

    if not results:
        return {
            "results": [],
            "count": 0,
            "message": "No bikes match those strict filters.",
        }

    return results


@app.get("/api/bikes")
def list_all_bikes():
    if "metadata_df" not in state:
        raise HTTPException(status_code=503, detail="Model bundle is not loaded.")
    bikes, source = get_catalog_bikes()
    return {
        "bikes": bikes,
        "count": len(bikes),
        "source": source,
    }


@app.get("/api/bikes/brands")
def search_brands(q: str = Query(default="", description="Brand search query")):
    if "metadata_df" not in state:
        raise HTTPException(status_code=503, detail="Model bundle is not loaded.")
    bikes, source = get_catalog_bikes()
    unique_brands = sorted(
        {str(b.get("brand")).strip() for b in bikes if b.get("brand")},
        key=lambda name: name.lower(),
    )

    scored: List[Tuple[int, str]] = []
    for brand in unique_brands:
        rank = _match_rank(brand, q)
        if rank is not None:
            scored.append((rank, brand))

    scored.sort(key=lambda pair: (pair[0], pair[1].lower()))
    brands = [name for _, name in scored]

    return {
        "brands": brands,
        "count": len(brands),
        "source": source,
    }


@app.get("/api/bikes/models")
def search_models(
    brand: str = Query(default="", description="Exact brand filter (optional)"),
    q: str = Query(default="", description="Model search query"),
):
    if "metadata_df" not in state:
        raise HTTPException(status_code=503, detail="Model bundle is not loaded.")
    bikes, source = get_catalog_bikes()

    norm_brand = brand.strip().lower()
    candidates = (
        [b for b in bikes if str(b.get("brand") or "").strip().lower() == norm_brand]
        if norm_brand
        else bikes
    )

    scored: List[Tuple[int, str, str, dict]] = []
    for bike in candidates:
        model_name = str(bike.get("model") or "")
        brand_name = str(bike.get("brand") or "")
        rank_model = _match_rank(model_name, q)
        rank_full = _match_rank(f"{brand_name} {model_name}", q) if not norm_brand else None
        ranks = [r for r in (rank_model, rank_full) if r is not None]
        if ranks:
            scored.append((min(ranks), brand_name.lower(), model_name.lower(), bike))

    scored.sort(key=lambda item: (item[0], item[1], item[2]))
    models = [item[3] for item in scored]

    return {
        "models": models,
        "count": len(models),
        "source": source,
    }
