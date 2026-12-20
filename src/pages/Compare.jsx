import "./Compare.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FiPlus,
  FiX,
  FiTrash2,
  FiSearch,
  FiAward,
  FiAlertCircle,
  FiRefreshCw,
  FiDatabase,
  FiCheck,
} from "react-icons/fi";
import BlurText from "../components/BlurText/BlurText";
import {
  fetchAllBikes,
  fetchBrands,
  fetchModels,
  formatINR,
} from "../services/api";

const MIN_SLOTS = 2;
const INITIAL_SLOTS = 3;
const MAX_SLOTS = 5;

const OVERVIEW_ROWS = [
  { key: "category", label: "Category", type: "badge" },
  { key: "price_segment", label: "Price Segment", type: "text" },
  { key: "price_inr", label: "Price (INR)", type: "currency", best: "min" },
  { key: "overall_score", label: "Overall Score", type: "overall", best: "max" },
];

const ENGINE_ROWS = [
  { key: "engine_cc", label: "Engine Displacement", unit: "cc", best: "max", decimals: 0 },
  { key: "power_bhp", label: "Max Power", unit: "bhp", best: "max", decimals: 1 },
  { key: "torque_nm", label: "Max Torque", unit: "Nm", best: "max", decimals: 1 },
  { key: "top_speed_kmph", label: "Top Speed", unit: "km/h", best: "max", decimals: 0 },
  { key: "mileage_kmpl", label: "Mileage", unit: "km/l", best: "max", decimals: 1 },
];

const DIMENSION_ROWS = [
  { key: "weight_kg", label: "Kerb Weight", unit: "kg", best: "min", decimals: 0 },
  { key: "ground_clearance_mm", label: "Ground Clearance", unit: "mm", best: "max", decimals: 0 },
  { key: "fuel_tank_l", label: "Fuel Tank", unit: "L", best: "max", decimals: 1 },
  { key: "seat_height_mm", label: "Seat Height", unit: "mm", best: null, decimals: 0 },
  { key: "recommended_min_height_cm", label: "Recommended Min Height", unit: "cm", best: null, decimals: 0 },
  { key: "riding_posture", label: "Riding Posture", type: "text" },
];

const SCORE_ROWS = [
  { key: "city_score", label: "City Agility", color: "#7c3aed", best: "max" },
  { key: "highway_score", label: "Highway Performance", color: "#ff6b00", best: "max" },
  { key: "touring_score", label: "Touring Comfort", color: "#3b82f6", best: "max" },
  { key: "offroad_score", label: "Off-Road Capability", color: "#10b981", best: "max" },
  { key: "beginner_friendly", label: "Beginner Friendliness", color: "#38bdf8", best: "max" },
  { key: "maintenance_score", label: "Maintenance & Parts", color: "#a855f7", best: "max" },
  { key: "pillion_comfort_score", label: "Pillion Comfort", color: "#fb923c", best: "max" },
  { key: "ownership_difficulty", label: "Ownership Difficulty", color: "#f43f5e", best: "min" },
];

function getBikeKey(bike) {
  if (!bike) return "";
  return `${String(bike.brand || "").trim().toLowerCase()}|${String(bike.model || "").trim().toLowerCase()}|${String(bike.category || "").trim().toLowerCase()}`;
}

function isPresent(val) {
  return val !== null && val !== undefined && val !== "" && !(typeof val === "number" && Number.isNaN(val));
}

function formatNumber(val, decimals = 0) {
  if (!isPresent(val)) return "—";
  const num = Number(val);
  if (!Number.isFinite(num)) return "—";
  if (decimals === 0) return Math.round(num).toLocaleString("en-IN");
  return Number.isInteger(num) ? String(num) : num.toFixed(decimals).replace(/\.0$/, "");
}

function createEmptySlot(slotId) {
  return { id: slotId, bike: null };
}

function BikeSlotSelector({
  slotIndex,
  bike,
  selectedKeys,
  duplicateCountMap,
  canRemoveEmpty,
  onSelectBike,
  onRemoveSlot,
  onApiError,
}) {
  const [brandQuery, setBrandQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [modelQuery, setModelQuery] = useState("");

  const [brandOptions, setBrandOptions] = useState([]);
  const [modelOptions, setModelOptions] = useState([]);
  const [brandLoading, setBrandLoading] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);

  const [openDropdown, setOpenDropdown] = useState(null); // "brand" | "model" | null
  const [notice, setNotice] = useState("");

  const wrapperRef = useRef(null);
  const modelInputRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Live brand search via GET /api/bikes/brands?q=
  useEffect(() => {
    if (bike || openDropdown !== "brand") return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setBrandLoading(true);
      try {
        const res = await fetchBrands(brandQuery, { signal: controller.signal });
        setBrandOptions(res.brands);
      } catch (err) {
        if (err?.name !== "AbortError") onApiError?.(err.message);
      } finally {
        setBrandLoading(false);
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [bike, openDropdown, brandQuery, onApiError]);

  // Live model search via GET /api/bikes/models?brand=&q=
  useEffect(() => {
    if (bike || openDropdown !== "model") return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setModelLoading(true);
      try {
        const res = await fetchModels(selectedBrand, modelQuery, {
          signal: controller.signal,
        });
        setModelOptions(res.models);
      } catch (err) {
        if (err?.name !== "AbortError") onApiError?.(err.message);
      } finally {
        setModelLoading(false);
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [bike, openDropdown, selectedBrand, modelQuery, onApiError]);

  const handlePickBrand = (brandName) => {
    setSelectedBrand(brandName);
    setBrandQuery(brandName);
    setModelQuery("");
    setNotice("");
    setOpenDropdown("model");
    // Auto-focus model input smoothly after brand selection
    requestAnimationFrame(() => {
      modelInputRef.current?.focus();
    });
  };

  const handlePickModel = (chosenBike) => {
    const key = getBikeKey(chosenBike);
    if (selectedKeys.has(key)) {
      setNotice(`${chosenBike.brand} ${chosenBike.model} is already added.`);
      return;
    }
    setNotice("");
    setOpenDropdown(null);
    setBrandQuery("");
    setSelectedBrand("");
    setModelQuery("");
    onSelectBike(chosenBike);
  };

  if (bike) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        className="cmp-slot cmp-slot-filled"
      >
        <div className="cmp-slot-top">
          <span className="cmp-slot-index">Bike {slotIndex + 1}</span>
          <button
            type="button"
            className="cmp-slot-remove"
            onClick={onRemoveSlot}
            aria-label={`Remove ${bike.brand} ${bike.model}`}
            title="Remove bike"
          >
            <FiX />
          </button>
        </div>

        <div className="cmp-filled-brand">{bike.brand}</div>
        <h4 className="cmp-filled-model">{bike.model}</h4>

        <div className="cmp-filled-meta">
          <span className="cmp-filled-cat">{bike.category}</span>
          <span className="cmp-filled-price">{formatINR(bike.price_inr)}</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      ref={wrapperRef}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="cmp-slot cmp-slot-empty"
    >
      <div className="cmp-slot-top">
        <span className="cmp-slot-index">Slot {slotIndex + 1}</span>
        {canRemoveEmpty && (
          <button
            type="button"
            className="cmp-slot-remove"
            onClick={onRemoveSlot}
            aria-label={`Remove slot ${slotIndex + 1}`}
            title="Remove empty slot"
          >
            <FiX />
          </button>
        )}
      </div>

      {/* Brand Autocomplete */}
      <div className="cmp-field">
        <label htmlFor={`cmp-brand-${slotIndex}`}>Brand</label>
        <div className="cmp-input-wrap">
          <FiSearch className="cmp-input-icon" aria-hidden="true" />
          <input
            id={`cmp-brand-${slotIndex}`}
            type="text"
            value={brandQuery}
            placeholder="Type e.g. KTM, Royal, TVS…"
            autoComplete="off"
            onFocus={() => setOpenDropdown("brand")}
            onChange={(e) => {
              const val = e.target.value;
              setBrandQuery(val);
              if (selectedBrand && val.trim().toLowerCase() !== selectedBrand.toLowerCase()) {
                setSelectedBrand("");
              }
              setNotice("");
              setOpenDropdown("brand");
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpenDropdown(null);
            }}
          />
          {brandQuery && (
            <button
              type="button"
              className="cmp-input-clear"
              aria-label="Clear brand"
              onClick={() => {
                setBrandQuery("");
                setSelectedBrand("");
                setModelQuery("");
                setNotice("");
                setOpenDropdown("brand");
              }}
            >
              <FiX />
            </button>
          )}
        </div>

        <AnimatePresence>
          {openDropdown === "brand" && (
            <motion.ul
              role="listbox"
              className="cmp-dropdown"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
            >
              {brandLoading && <li className="cmp-dropdown-status">Searching brands…</li>}
              {!brandLoading && brandOptions.length === 0 && (
                <li className="cmp-dropdown-status">No matching brands</li>
              )}
              {!brandLoading &&
                brandOptions.map((brandName) => (
                  <li key={brandName}>
                    <button
                      type="button"
                      className={`cmp-dropdown-item ${selectedBrand === brandName ? "active" : ""
                        }`}
                      onClick={() => handlePickBrand(brandName)}
                    >
                      <span>{brandName}</span>
                      {selectedBrand === brandName && <FiCheck aria-hidden="true" />}
                    </button>
                  </li>
                ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {/* Model Autocomplete */}
      <div className="cmp-field">
        <label htmlFor={`cmp-model-${slotIndex}`}>
          Model {selectedBrand ? `(${selectedBrand})` : ""}
        </label>
        <div className="cmp-input-wrap">
          <FiSearch className="cmp-input-icon" aria-hidden="true" />
          <input
            ref={modelInputRef}
            id={`cmp-model-${slotIndex}`}
            type="text"
            value={modelQuery}
            placeholder={selectedBrand ? `Search ${selectedBrand} models…` : "Search any model…"}
            autoComplete="off"
            onFocus={() => setOpenDropdown("model")}
            onChange={(e) => {
              setModelQuery(e.target.value);
              setNotice("");
              setOpenDropdown("model");
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpenDropdown(null);
            }}
          />
          {modelQuery && (
            <button
              type="button"
              className="cmp-input-clear"
              aria-label="Clear model"
              onClick={() => {
                setModelQuery("");
                setNotice("");
                setOpenDropdown("model");
              }}
            >
              <FiX />
            </button>
          )}
        </div>

        <AnimatePresence>
          {openDropdown === "model" && (
            <motion.ul
              role="listbox"
              className="cmp-dropdown"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
            >
              {modelLoading && <li className="cmp-dropdown-status">Searching models…</li>}
              {!modelLoading && modelOptions.length === 0 && (
                <li className="cmp-dropdown-status">No matching models</li>
              )}
              {!modelLoading &&
                modelOptions.map((item) => {
                  const key = getBikeKey(item);
                  const alreadyAdded = selectedKeys.has(key);
                  const dupNameKey = `${String(item.brand).toLowerCase()}|${String(item.model).toLowerCase()}`;
                  const hasVariant = (duplicateCountMap.get(dupNameKey) || 0) > 1;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        disabled={alreadyAdded}
                        className={`cmp-dropdown-item model-option ${alreadyAdded ? "disabled" : ""
                          }`}
                        onClick={() => handlePickModel(item)}
                      >
                        <div className="cmp-model-option-main">
                          <strong>
                            {selectedBrand ? item.model : `${item.brand} ${item.model}`}
                          </strong>
                          <span className="cmp-model-option-sub">
                            {hasVariant ? `${item.category} • ` : ""}
                            {formatINR(item.price_inr)}
                          </span>
                        </div>
                        {alreadyAdded && <span className="cmp-added-tag">Added</span>}
                      </button>
                    </li>
                  );
                })}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {notice && <p className="cmp-slot-notice">{notice}</p>}
    </motion.div>
  );
}

    function Compare({
      slots: externalSlots,
      setSlots: externalSetSlots,
      slotCounterRef: externalCounterRef,
      externalNotice = "",
      onClearExternalNotice,
    } = {}) {
      const internalCounterRef = useRef(INITIAL_SLOTS);
      const [internalSlots, setInternalSlots] = useState(() =>
        Array.from({ length: INITIAL_SLOTS }, (_, i) => createEmptySlot(i + 1))
      );

      const slots = externalSlots ?? internalSlots;
      const setSlots = externalSetSlots ?? setInternalSlots;
      const slotCounterRef = externalCounterRef ?? internalCounterRef;

      const [highlightBest, setHighlightBest] = useState(true);
      const [catalogSource, setCatalogSource] = useState(null);
      const [catalogCount, setCatalogCount] = useState(0);
      const [apiError, setApiError] = useState(null);
      const [duplicateCountMap, setDuplicateCountMap] = useState(() => new Map());

      const applyCatalogData = useCallback(
        (bikes, source) => {
          setCatalogSource(source);
          setCatalogCount(bikes.length);
          const counts = new Map();
          const byBmc = new Map();
          const byBm = new Map();

          bikes.forEach((b) => {
            const bk = String(b.brand || "").trim().toLowerCase();
            const mk = String(b.model || "").trim().toLowerCase();
            const ck = String(b.category || "").trim().toLowerCase();
            const pairKey = `${bk}|${mk}`;
            counts.set(pairKey, (counts.get(pairKey) || 0) + 1);
            byBmc.set(`${pairKey}|${ck}`, b);
            if (!byBm.has(pairKey)) byBm.set(pairKey, b);
          });
          setDuplicateCountMap(counts);

          // Hydrate any bikes sent from Discover (/api/recommend) with full Supabase specs
          setSlots((prev) => {
            let changed = false;
            const next = prev.map((slot) => {
              if (!slot.bike) return slot;
              const needsHydration =
                slot.bike.engine_cc === undefined ||
                slot.bike.engine_cc === null ||
                slot.bike.engine_cc === 0;
              if (!needsHydration) return slot;

              const bk = String(slot.bike.brand || "").trim().toLowerCase();
              const mk = String(slot.bike.model || "").trim().toLowerCase();
              const ck = String(slot.bike.category || "").trim().toLowerCase();
              const fullBike = byBmc.get(`${bk}|${mk}|${ck}`) || byBm.get(`${bk}|${mk}`);
              if (!fullBike) return slot;

              changed = true;
              return {
                ...slot,
                bike: {
                  ...slot.bike,
                  ...fullBike,
                },
              };
            });
            return changed ? next : prev;
          });
        },
        [setSlots]
      );

      const loadCatalogMeta = useCallback(async () => {
        setApiError(null);
        try {
          const { bikes, source } = await fetchAllBikes();
          applyCatalogData(bikes, source);
        } catch (err) {
          setApiError(err.message);
        }
      }, [applyCatalogData]);

      useEffect(() => {
        let active = true;
        fetchAllBikes()
          .then(({ bikes, source }) => {
            if (!active) return;
            applyCatalogData(bikes, source);
          })
          .catch((err) => {
            if (!active) return;
            setApiError(err.message);
          });
        return () => {
          active = false;
        };
      }, [applyCatalogData]);

      const selectedBikes = useMemo(
        () => slots.map((s) => s.bike).filter(Boolean),
        [slots]
      );

      const selectedKeys = useMemo(
        () => new Set(selectedBikes.map((b) => getBikeKey(b))),
        [selectedBikes]
      );

      const handleSelectBike = (slotId, bike) => {
        setSlots((prev) =>
          prev.map((slot) => (slot.id === slotId ? { ...slot, bike } : slot))
        );
      };

      const handleRemoveSlot = (slotId) => {
        setSlots((prev) => {
          const target = prev.find((s) => s.id === slotId);
          if (target?.bike) {
            // Clear bike if removing would drop below MIN_SLOTS, otherwise remove slot completely
            if (prev.length <= MIN_SLOTS) {
              return prev.map((s) => (s.id === slotId ? { ...s, bike: null } : s));
            }
            return prev.filter((s) => s.id !== slotId);
          }
          if (prev.length <= MIN_SLOTS) return prev;
          return prev.filter((s) => s.id !== slotId);
        });
      };

      const handleAddSlot = () => {
        if (slots.length >= MAX_SLOTS) return;
        slotCounterRef.current += 1;
        setSlots((prev) => [...prev, createEmptySlot(slotCounterRef.current)]);
      };

      const handleClearAll = () => {
        slotCounterRef.current += INITIAL_SLOTS;
        setSlots(
          Array.from({ length: INITIAL_SLOTS }, (_, i) =>
            createEmptySlot(slotCounterRef.current - INITIAL_SLOTS + i + 1)
          )
        );
      };

      const getWinnerValue = (row) => {
        if (!highlightBest || !row.best || selectedBikes.length < 2) return null;
        const nums = selectedBikes
          .map((b) => b[row.key])
          .filter((v) => isPresent(v) && Number.isFinite(Number(v)))
          .map(Number);

        if (nums.length < 2) return null;
        const min = Math.min(...nums);
        const max = Math.max(...nums);
        if (min === max) return null; // Tie across all bikes — highlight none
        return row.best === "min" ? min : max;
      };

      const isWinner = (bike, row, winnerVal) => {
        if (winnerVal === null) return false;
        const val = bike[row.key];
        if (!isPresent(val) || !Number.isFinite(Number(val))) return false;
        return Number(val) === winnerVal;
      };

      return (
        <section id="compare" className="compare-section">
          <div className="compare-container">
            {/* Heading */}
            <div className="compare-header">
              <span className="compare-eyebrow">
                <FiDatabase aria-hidden="true" />
                Side-by-Side Spec Matrix
                {catalogSource && (
                  <>
                    {" • "}
                    {catalogSource === "supabase"
                      ? `Supabase (${catalogCount} bikes)`
                      : `ML Bundle (${catalogCount} bikes)`}
                  </>
                )}
              </span>

              <BlurText
                text="Compare Bikes Head-to-Head"
                delay={60}
                animateBy="words"
                direction="top"
                className="compare-heading"
              />

              <p className="compare-subtitle">
                Pick up to <strong>5 motorcycles</strong> with instant brand &amp; model search. Compare real pricing, engine output, ergonomics, and BikeDex scores side by side.
              </p>
            </div>

            {/* Optional notice when coming from Discover Compare button */}
            {externalNotice && (
              <div className="compare-notice-banner" role="status">
                <span>{externalNotice}</span>
                {typeof onClearExternalNotice === "function" && (
                  <button
                    type="button"
                    className="compare-notice-close"
                    aria-label="Dismiss notice"
                    onClick={onClearExternalNotice}
                  >
                    <FiX />
                  </button>
                )}
              </div>
            )}

            {/* Error banner if API is unreachable */}
            {apiError && (
              <div className="compare-error-banner" role="alert">
                <div className="compare-error-content">
                  <FiAlertCircle aria-hidden="true" />
                  <span>{apiError}</span>
                </div>
                <button type="button" className="compare-retry-btn" onClick={loadCatalogMeta}>
                  <FiRefreshCw aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Controls Bar */}
            <div className="compare-controls">
              <div className="compare-controls-left">
                <span className="compare-count-badge">
                  <strong>{selectedBikes.length}</strong> / {MAX_SLOTS} bikes selected
                </span>

                <button
                  type="button"
                  className="compare-add-btn"
                  onClick={handleAddSlot}
                  disabled={slots.length >= MAX_SLOTS}
                >
                  <FiPlus aria-hidden="true" />
                  <span>{slots.length >= MAX_SLOTS ? "Max 5 Bikes" : "Add Bike"}</span>
                </button>

                <button
                  type="button"
                  className="compare-clear-btn"
                  onClick={handleClearAll}
                  disabled={selectedBikes.length === 0 && slots.length === INITIAL_SLOTS}
                >
                  <FiTrash2 aria-hidden="true" />
                  <span>Clear All</span>
                </button>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={highlightBest}
                className={`highlight-toggle ${highlightBest ? "on" : ""}`}
                onClick={() => setHighlightBest((prev) => !prev)}
              >
                <FiAward aria-hidden="true" />
                <span>Highlight Best</span>
                <span className="toggle-track" aria-hidden="true">
                  <span className="toggle-thumb" />
                </span>
              </button>
            </div>

            {/* Slots Grid */}
            <div className={`compare-slots-grid slots-${Math.min(slots.length, 5)}`}>
              <AnimatePresence initial={false}>
                {slots.map((slot, index) => (
                  {
                    slots.map((slot, index) => (
                      <BikeSlotSelector
                        key={slot.id}
                        slotIndex={index}
                        bike={slot.bike}
                        selectedKeys={selectedKeys}
                        duplicateCountMap={duplicateCountMap}
                        canRemoveEmpty={slots.length > MIN_SLOTS}
                        onSelectBike={(chosen) => handleSelectBike(slot.id, chosen)}
                        onRemoveSlot={() => handleRemoveSlot(slot.id)}
                        onApiError={(msg) => setApiError(msg)}
                      />
                    ))
                  }
          </AnimatePresence>
            </div>

            {/* Comparison Matrix */}
            {selectedBikes.length === 0 ? (
              <div className="compare-empty-matrix">
                <h3>Start Building Your Comparison</h3>
                <p>
                  Search a brand like <strong>Kawasaki</strong>, <strong>KTM</strong>, or{" "}
                  <strong>Royal Enfield</strong> in any slot above to populate specs and scores instantly.
                </p>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="matrix-card"
              >
                <div className="matrix-scroll">
                  <table className="matrix-table">
                    <thead>
                      <tr>
                        <th className="sticky-col matrix-corner">Specification</th>
                        {selectedBikes.map((bike) => (
                          <th key={getBikeKey(bike)} className="matrix-bike-col">
                            <div className="matrix-head-top">
                              <span className="matrix-brand">{bike.brand}</span>
                              <button
                                type="button"
                                className="matrix-remove-mini"
                                aria-label={`Remove ${bike.brand} ${bike.model}`}
                                onClick={() => {
                                  const found = slots.find(
                                    (s) => s.bike && getBikeKey(s.bike) === getBikeKey(bike)
                                  );
                                  if (found) handleRemoveSlot(found.id);
                                }}
                              >
                                <FiX />
                              </button>
                            </div>
                            <div className="matrix-model">{bike.model}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {/* Overview & Price */}
                      <tr className="matrix-group-row">
                        <td className="sticky-col" colSpan={selectedBikes.length + 1}>
                          Overview &amp; Price
                        </td>
                      </tr>
                      {OVERVIEW_ROWS.map((row) => {
                        const winnerVal = getWinnerValue(row);
                        return (
                          <tr key={row.key}>
                            <td className="sticky-col matrix-label">{row.label}</td>
                            {selectedBikes.map((bike) => {
                              const raw = bike[row.key];
                              const won = isWinner(bike, row, winnerVal);
                              return (
                                <td key={getBikeKey(bike)} className={won ? "winner-cell" : ""}>
                                  {!isPresent(raw) ? (
                                    <span className="null-val">—</span>
                                  ) : row.type === "badge" ? (
                                    <span className="matrix-cat-pill">{raw}</span>
                                  ) : row.type === "currency" ? (
                                    <span className="matrix-price">{formatINR(raw)}</span>
                                  ) : row.type === "overall" ? (
                                    <span className="matrix-overall">
                                      <strong>{Number(raw).toFixed(1)}</strong>
                                      <small> / 10</small>
                                    </span>
                                  ) : (
                                    raw
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}

                      {/* Engine & Performance */}
                      <tr className="matrix-group-row">
                        <td className="sticky-col" colSpan={selectedBikes.length + 1}>
                          Engine &amp; Performance
                        </td>
                      </tr>
                      {ENGINE_ROWS.map((row) => {
                        const winnerVal = getWinnerValue(row);
                        return (
                          <tr key={row.key}>
                            <td className="sticky-col matrix-label">{row.label}</td>
                            {selectedBikes.map((bike) => {
                              const raw = bike[row.key];
                              const won = isWinner(bike, row, winnerVal);
                              return (
                                <td key={getBikeKey(bike)} className={won ? "winner-cell" : ""}>
                                  {!isPresent(raw) ? (
                                    <span className="null-val">—</span>
                                  ) : (
                                    <>
                                      <strong>{formatNumber(raw, row.decimals)}</strong>{" "}
                                      <span className="matrix-unit">{row.unit}</span>
                                    </>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}

                      {/* Dimensions & Ergonomics */}
                      <tr className="matrix-group-row">
                        <td className="sticky-col" colSpan={selectedBikes.length + 1}>
                          Dimensions &amp; Ergonomics
                        </td>
                      </tr>
                      {DIMENSION_ROWS.map((row) => {
                        const winnerVal = getWinnerValue(row);
                        return (
                          <tr key={row.key}>
                            <td className="sticky-col matrix-label">{row.label}</td>
                            {selectedBikes.map((bike) => {
                              const raw = bike[row.key];
                              const won = isWinner(bike, row, winnerVal);
                              return (
                                <td key={getBikeKey(bike)} className={won ? "winner-cell" : ""}>
                                  {!isPresent(raw) ? (
                                    <span className="null-val">—</span>
                                  ) : row.type === "text" ? (
                                    raw
                                  ) : (
                                    <>
                                      <strong>{formatNumber(raw, row.decimals)}</strong>{" "}
                                      <span className="matrix-unit">{row.unit}</span>
                                    </>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}

                      {/* BikeDex Scores */}
                      <tr className="matrix-group-row">
                        <td className="sticky-col" colSpan={selectedBikes.length + 1}>
                          BikeDex Scores (1–10)
                        </td>
                      </tr>
                      {SCORE_ROWS.map((row) => {
                        const winnerVal = getWinnerValue(row);
                        return (
                          <tr key={row.key}>
                            <td className="sticky-col matrix-label">{row.label}</td>
                            {selectedBikes.map((bike) => {
                              const raw = bike[row.key];
                              const valid = isPresent(raw) && Number.isFinite(Number(raw));
                              const num = valid ? Number(raw) : 0;
                              const pct = Math.min(100, Math.max(0, (num / 10) * 100));
                              const won = isWinner(bike, row, winnerVal);

                              return (
                                <td key={getBikeKey(bike)} className={won ? "winner-cell" : ""}>
                                  {!valid ? (
                                    <span className="null-val">—</span>
                                  ) : (
                                    <div className="matrix-score-cell">
                                      <div className="matrix-score-meta">
                                        <strong>{Number.isInteger(num) ? num : num.toFixed(1)}</strong>
                                        <span>/10</span>
                                      </div>
                                      <div className="matrix-score-track">
                                        <motion.div
                                          className="matrix-score-fill"
                                          initial={{ width: 0 }}
                                          animate={{ width: `${pct}%` }}
                                          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                                          style={{ background: row.color }}
                                        />
                                      </div>
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </div>
        </section>
      );
    }

export default Compare;