import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Dict, List, Optional

import joblib
import numpy as np
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

MODEL_CANDIDATE_PATHS = [
    Path(os.getenv("MODEL_PATH")) if os.getenv("MODEL_PATH") else None,
    BASE_DIR / "bikedex_model_bundle.pkl",
    ROOT_DIR / "bikedex_model_bundle.pkl",
    ROOT_DIR / "src" / "services" / "bikedex_model_bundle.pkl",
]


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


state: dict = {}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    loaded = load_bundle()
    state.update(loaded)
    print(
        f"[BikeDex API] Loaded {len(loaded['metadata_df'])} bikes "
        f"({len(loaded['feature_cols'])} features) from {loaded['model_path']}"
    )
    yield
    state.clear()


app = FastAPI(
    title="BikeDex Recommendation API",
    version="1.0.0",
    description="Data-driven Indian motorcycle recommendation engine powered by bikedex_model_bundle.pkl.",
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
    # Convert any numpy scalars cleanly to native Python types for JSON serialization
    cleaned: List[dict] = []
    for row in records:
        item = {}
        for k, v in row.items():
            if isinstance(v, (np.integer,)):
                item[k] = int(v)
            elif isinstance(v, (np.floating,)):
                item[k] = None if np.isnan(v) else float(v)
            else:
                item[k] = v
        cleaned.append(item)

    return cleaned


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

