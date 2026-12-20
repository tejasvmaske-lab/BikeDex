import "./Results.css";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FiEdit2,
  FiRotateCw,
  FiRotateCcw,
  FiColumns,
  FiX,
  FiCheck,
  FiSliders,
  FiAlertCircle,
  FiTrendingUp,
  FiRefreshCw,
} from "react-icons/fi";
import BlurText from "../components/BlurText/BlurText";
import CountUp from "../components/CountUp/CountUp";
import { formatINR, normalizeOwnershipDifficulty } from "../services/api";

const SCORE_METRICS = [
  { key: "city_score", label: "City Agility", color: "#7c3aed" },
  { key: "highway_score", label: "Highway Perf.", color: "#ff6b00" },
  { key: "touring_score", label: "Touring", color: "#3b82f6" },
  { key: "offroad_score", label: "Off-Road", color: "#10b981" },
  { key: "beginner_friendly", label: "Beginner Friendly", color: "#38bdf8" },
  { key: "maintenance_score", label: "Maintenance", color: "#a855f7" },
  { key: "pillion_comfort_score", label: "Pillion Comfort", color: "#fb923c" },
];

const CARD_GLOWS = ["purple", "blue", "orange", "green"];

function getDifficultyTone(score) {
  if (score <= 3) return "easy";
  if (score <= 6) return "medium";
  return "hard";
}

function Results({
  results = [],
  formData,
  source = "api",
  error = null,
  emptyMessage = "",
  onRetry,
  onEditPreferences,
  onRelaxFilters,
  onCompareBike,
}) {
  const [sortBy, setSortBy] = useState("match");
  const [flippedIds, setFlippedIds] = useState({});
  const [compareIds, setCompareIds] = useState([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const sortedResults = useMemo(() => {
    const list = [...results];
    if (sortBy === "overall") {
      list.sort((a, b) => b.overall_score - a.overall_score || b.match_score - a.match_score);
    } else if (sortBy === "price_asc") {
      list.sort((a, b) => a.price_inr - b.price_inr || b.match_score - a.match_score);
    } else {
      list.sort((a, b) => b.match_score - a.match_score || b.overall_score - a.overall_score);
    }
    return list;
  }, [results, sortBy]);

  const compareBikes = useMemo(
    () => sortedResults.filter((bike) => compareIds.includes(bike.id)),
    [sortedResults, compareIds]
  );

  useEffect(() => {
    if (!isCompareOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsCompareOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCompareOpen]);

  const toggleFlip = (id) => {
    setFlippedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

    const toggleCompare = (e, bike) => {
      e.stopPropagation();
      if (typeof onCompareBike === "function") {
        onCompareBike(bike);
        return;
      }
      const { id } = bike;
      setCompareIds((prev) => {
        if (prev.includes(id)) {
          return prev.filter((item) => item !== id);
        }
        if (prev.length >= 3) {
          return [...prev.slice(1), id];
        }
        return [...prev, id];
      });
    };

    const handleCardPointerMove = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      e.currentTarget.style.setProperty("--mx", `${x}%`);
      e.currentTarget.style.setProperty("--my", `${y}%`);
    };

    const activeCategoryLabel =
      !formData.preferred_category || formData.preferred_category === "Any"
        ? "Any Category"
        : formData.preferred_category;

    const activeBrandsLabel =
      Array.isArray(formData.preferred_brands) && formData.preferred_brands.length > 0
        ? formData.preferred_brands.join(", ")
        : null;

    const bestInCompare = (getter, mode = "max") => {
      if (compareBikes.length < 2) return null;
      const values = compareBikes.map((b) => Number(getter(b)));
      return mode === "min" ? Math.min(...values) : Math.max(...values);
    };

    return (
      <div className="results-section">
        {/* Header */}
        <div className="results-hero">
          <span className="results-eyebrow">
            <FiTrendingUp aria-hidden="true" />
            Personalized Matches • {source === "api" ? "Live ML Engine" : "BikeDex Engine"}
          </span>

          <BlurText
            text="Your Top Motorcycle Matches"
            delay={60}
            animateBy="words"
            direction="top"
            className="results-heading"
          />

          <p className="results-subtitle">
            Ranked against your budget, ergonomics, riding priorities, and long-term ownership comfort.
            Click any card to flip for its full 7-metric score breakdown.
          </p>
        </div>

        {/* Top Summary Bar */}
        <div className="results-summary-bar">
          <div className="summary-filters">
            <div className="summary-pill">
              <span className="summary-label">Budget</span>
              <strong>{formatINR(formData.budget_inr)}</strong>
            </div>
            <div className="summary-pill">
              <span className="summary-label">Rider Height</span>
              <strong>{formData.rider_height_cm} cm</strong>
            </div>
            <div className="summary-pill">
              <span className="summary-label">Category</span>
              <strong>{activeCategoryLabel}</strong>
            </div>
            {activeBrandsLabel && (
              <div className="summary-pill brand-pill-summary">
                <span className="summary-label">Brands</span>
                <strong>{activeBrandsLabel}</strong>
              </div>
            )}
          </div>

          <button type="button" className="edit-prefs-btn" onClick={onEditPreferences}>
            <FiEdit2 aria-hidden="true" />
            <span>Edit Preferences</span>
          </button>
        </div>

        {error ? (
          /* Error State */
          <motion.div
            className="results-empty-state results-error-state"
            role="alert"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="empty-icon-wrap error-icon-wrap" aria-hidden="true">
              <FiAlertCircle />
            </div>
            <h3>Couldn&apos;t Connect to Recommendation Engine</h3>
            <p>{error}</p>
            <div className="empty-actions">
              {typeof onRetry === "function" && (
                <button type="button" className="relax-filters-btn" onClick={onRetry}>
                  <FiRefreshCw aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
              <button type="button" className="edit-prefs-btn secondary" onClick={onEditPreferences}>
                <FiEdit2 aria-hidden="true" />
                <span>Edit Preferences</span>
              </button>
            </div>
          </motion.div>
        ) : results.length === 0 ? (
          /* Empty State */
          <motion.div
            className="results-empty-state"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="empty-icon-wrap" aria-hidden="true">
              <FiAlertCircle />
            </div>
            <h3>No Exact Matches Found</h3>
            <p>
              {emptyMessage ? `${emptyMessage} ` : ""}
              Your current combination of budget ({formatINR(formData.budget_inr)}), height (
              {formData.rider_height_cm} cm), category ({activeCategoryLabel})
              {activeBrandsLabel ? `, and brands (${activeBrandsLabel})` : ""} is a little too strict.
              Try relaxing filters to widen your recommendations.
            </p>
            <div className="empty-actions">
              <button type="button" className="relax-filters-btn" onClick={onRelaxFilters}>
                <FiSliders aria-hidden="true" />
                <span>Relax Filters</span>
              </button>
              <button type="button" className="edit-prefs-btn secondary" onClick={onEditPreferences}>
                <FiEdit2 aria-hidden="true" />
                <span>Edit Preferences</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <>
            {/* Sorting & Compare Toolbar */}
            <div className="results-toolbar">
              <div className="toolbar-left">
                <span className="results-count">
                  Showing <strong>{sortedResults.length}</strong>{" "}
                  {sortedResults.length === 1 ? "motorcycle" : "motorcycles"}
                </span>
              </div>

              <div className="toolbar-right">
                <div className="sort-group" role="group" aria-label="Sort recommendations">
                  <span className="sort-label">Sort by:</span>
                  <button
                    type="button"
                    className={`sort-pill ${sortBy === "match" ? "active" : ""}`}
                    onClick={() => setSortBy("match")}
                  >
                    Match %
                  </button>
                  <button
                    type="button"
                    className={`sort-pill ${sortBy === "overall" ? "active" : ""}`}
                    onClick={() => setSortBy("overall")}
                  >
                    Overall Score
                  </button>
                  <button
                    type="button"
                    className={`sort-pill ${sortBy === "price_asc" ? "active" : ""}`}
                    onClick={() => setSortBy("price_asc")}
                  >
                    Price (Low–High)
                  </button>
                </div>
              </div>
            </div>

            {/* Cards Grid */}
            <div className="results-grid">
              {sortedResults.map((bike, index) => {
                const isFlipped = !!flippedIds[bike.id];
                const isSelectedForCompare = compareIds.includes(bike.id);
                const glowClass = CARD_GLOWS[index % CARD_GLOWS.length];
                const ownership = normalizeOwnershipDifficulty(bike.ownership_difficulty);
                const diffTone = getDifficultyTone(ownership.score);

                return (
                  <motion.article
                    key={bike.id}
                    layout
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.05 }}
                    className={`bike-flip-card glow-${glowClass} ${isFlipped ? "is-flipped" : ""} ${isSelectedForCompare ? "is-compared" : ""
                      }`}
                    onMouseMove={handleCardPointerMove}
                  >
                    <div className="bike-flip-inner">
                      {/* Front Face */}
                      <div className="bike-face bike-front" onClick={() => toggleFlip(bike.id)}>
                        <div className="card-spotlight" aria-hidden="true" />

                        <div className="bike-card-top">
                          <div className="badge-cluster">
                            <span className="rank-chip">#{index + 1}</span>
                            <span className="category-chip">{bike.category}</span>
                          </div>

                          <div className="match-badge">
                            <CountUp
                              from={bike.match_score > 15 ? Math.floor(bike.match_score - 15) : 0}
                              to={bike.match_score}
                              duration={0.9}
                              className="match-number"
                            />
                            <span>% Match</span>
                          </div>
                        </div>

                        <div className="bike-title-block">
                          <span className="bike-brand">{bike.brand}</span>
                          <h3 className="bike-model">{bike.model}</h3>
                        </div>

                        <div className="bike-price-row">
                          <div className="bike-price">{formatINR(bike.price_inr)}</div>
                          <div className="overall-pill">
                            <strong>{Number(bike.overall_score).toFixed(1)}</strong>
                            <span>/ 10</span>
                          </div>
                        </div>

                        <div className="bike-specs-grid">
                          <div className="spec-item">
                            <span className="spec-label">Seat Height</span>
                            <span className="spec-value">{bike.seat_height_mm} mm</span>
                          </div>
                          <div className="spec-item">
                            <span className="spec-label">Min Rider Height</span>
                            <span className="spec-value">{bike.recommended_min_height_cm} cm</span>
                          </div>
                          <div className="spec-item">
                            <span className="spec-label">Riding Posture</span>
                            <span className="spec-value">{bike.riding_posture}</span>
                          </div>
                          <div className="spec-item">
                            <span className="spec-label">Ownership Diff.</span>
                            <span className={`diff-badge tone-${diffTone}`}>
                              {ownership.score}/10 • {ownership.label}
                            </span>
                          </div>
                        </div>

                        <div className="bike-card-actions">
                          <button
                            type="button"
                            className={`compare-toggle-btn ${isSelectedForCompare ? "selected" : ""}`}
                            onClick={(e) => toggleCompare(e, bike)}
                          >
                            {isSelectedForCompare ? (
                              <>
                                <FiCheck aria-hidden="true" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <FiColumns aria-hidden="true" />
                                <span>Compare</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            className="flip-trigger-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFlip(bike.id);
                            }}
                          >
                            <FiRotateCw aria-hidden="true" />
                            <span>Score Breakdown</span>
                          </button>
                        </div>
                      </div>

                      {/* Back Face */}
                      <div className="bike-face bike-back" onClick={() => toggleFlip(bike.id)}>
                        <div className="back-header">
                          <div>
                            <span className="bike-brand">{bike.brand}</span>
                            <h3 className="back-model">{bike.model}</h3>
                          </div>
                          <span className="back-score-tag">
                            {Number(bike.overall_score).toFixed(1)}/10
                          </span>
                        </div>

                        <div className="score-breakdown-list">
                          {SCORE_METRICS.map((metric) => {
                            const scoreVal = Number(bike[metric.key] ?? 0);
                            const pct = Math.min(100, Math.max(0, (scoreVal / 10) * 100));
                            return (
                              <div className="breakdown-row" key={metric.key}>
                                <div className="breakdown-meta">
                                  <span>{metric.label}</span>
                                  <strong>{scoreVal}/10</strong>
                                </div>
                                <div className="breakdown-track">
                                  <div
                                    className="breakdown-fill"
                                    style={{
                                      width: isFlipped ? `${pct}%` : "0%",
                                      background: metric.color,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {(bike.engine_cc > 0 || bike.power_bhp > 0 || bike.mileage_kmpl > 0) && (
                          <div className="quick-specs-strip">
                            {bike.engine_cc > 0 && (
                              <span>{Math.round(bike.engine_cc)} cc</span>
                            )}
                            {bike.power_bhp > 0 && (
                              <span>{bike.power_bhp} bhp</span>
                            )}
                            {bike.mileage_kmpl > 0 && (
                              <span>{bike.mileage_kmpl} km/l</span>
                            )}
                            {bike.weight_kg > 0 && (
                              <span>{Math.round(bike.weight_kg)} kg</span>
                            )}
                          </div>
                        )}

                        <div className="bike-card-actions">
                          <button
                            type="button"
                            className={`compare-toggle-btn ${isSelectedForCompare ? "selected" : ""}`}
                            onClick={(e) => toggleCompare(e, bike)}
                          >
                            {isSelectedForCompare ? (
                              <>
                                <FiCheck aria-hidden="true" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <FiColumns aria-hidden="true" />
                                <span>Compare</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            className="flip-trigger-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFlip(bike.id);
                            }}
                          >
                            <FiRotateCcw aria-hidden="true" />
                            <span>Back</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </>
        )}

        {/* Floating Compare Dock */}
        <AnimatePresence>
          {compareBikes.length > 0 && (
            <motion.div
              className="compare-dock"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              <div className="dock-bikes">
                {compareBikes.map((bike) => (
                  <span key={bike.id} className="dock-chip">
                    {bike.brand} {bike.model}
                    <button
                      type="button"
                      aria-label={`Remove ${bike.model} from comparison`}
                      onClick={() =>
                        setCompareIds((prev) => prev.filter((item) => item !== bike.id))
                      }
                    >
                      <FiX />
                    </button>
                  </span>
                ))}
                {compareBikes.length < 2 && (
                  <span className="dock-hint">Select 1 more bike to compare (max 3)</span>
                )}
              </div>

              <div className="dock-actions">
                <button
                  type="button"
                  className="dock-clear-btn"
                  onClick={() => setCompareIds([])}
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="dock-compare-btn"
                  disabled={compareBikes.length < 2}
                  onClick={() => setIsCompareOpen(true)}
                >
                  <FiColumns aria-hidden="true" />
                  <span>Compare ({compareBikes.length}/3)</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Side-by-Side Comparison Modal */}
        <AnimatePresence>
          {isCompareOpen && compareBikes.length >= 2 && (
            <motion.div
              className="compare-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCompareOpen(false)}
            >
              <motion.div
                className="compare-modal"
                role="dialog"
                aria-modal="true"
                aria-label="Side-by-side motorcycle comparison"
                initial={{ opacity: 0, scale: 0.94, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 18 }}
                transition={{ duration: 0.25 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="compare-modal-header">
                  <div>
                    <h3>Side-by-Side Comparison</h3>
                    <p>Best values in each row are highlighted for quick decision making.</p>
                  </div>
                  <button
                    type="button"
                    className="modal-close-btn"
                    onClick={() => setIsCompareOpen(false)}
                    aria-label="Close comparison"
                  >
                    <FiX />
                  </button>
                </div>

                <div className="compare-table-wrap">
                  <table className="compare-table">
                    <thead>
                      <tr>
                        <th className="metric-col">Metric</th>
                        {compareBikes.map((bike) => (
                          <th key={bike.id}>
                            <span className="cmp-brand">{bike.brand}</span>
                            <div className="cmp-model">{bike.model}</div>
                            <span className="category-chip small">{bike.category}</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="metric-col">Match %</td>
                        {compareBikes.map((b) => {
                          const isBest = b.match_score === bestInCompare((x) => x.match_score, "max");
                          return (
                            <td key={b.id} className={isBest ? "best-cell" : ""}>
                              {b.match_score}%
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <td className="metric-col">Overall Score</td>
                        {compareBikes.map((b) => {
                          const isBest =
                            b.overall_score === bestInCompare((x) => x.overall_score, "max");
                          return (
                            <td key={b.id} className={isBest ? "best-cell" : ""}>
                              {Number(b.overall_score).toFixed(1)} / 10
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <td className="metric-col">Price (INR)</td>
                        {compareBikes.map((b) => {
                          const isBest = b.price_inr === bestInCompare((x) => x.price_inr, "min");
                          return (
                            <td key={b.id} className={isBest ? "best-cell" : ""}>
                              {formatINR(b.price_inr)}
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <td className="metric-col">Seat Height</td>
                        {compareBikes.map((b) => (
                          <td key={b.id}>{b.seat_height_mm} mm</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="metric-col">Min Rider Height</td>
                        {compareBikes.map((b) => (
                          <td key={b.id}>{b.recommended_min_height_cm} cm</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="metric-col">Riding Posture</td>
                        {compareBikes.map((b) => (
                          <td key={b.id}>{b.riding_posture}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="metric-col">Ownership Difficulty</td>
                        {compareBikes.map((b) => {
                          const own = normalizeOwnershipDifficulty(b.ownership_difficulty);
                          const isBest =
                            own.score ===
                            bestInCompare(
                              (x) => normalizeOwnershipDifficulty(x.ownership_difficulty).score,
                              "min"
                            );
                          return (
                            <td key={b.id} className={isBest ? "best-cell" : ""}>
                              {own.score}/10 ({own.label})
                            </td>
                          );
                        })}
                      </tr>
                      {SCORE_METRICS.map((metric) => {
                        const maxVal = bestInCompare((x) => x[metric.key] ?? 0, "max");
                        return (
                          <tr key={metric.key}>
                            <td className="metric-col">{metric.label}</td>
                            {compareBikes.map((b) => {
                              const val = Number(b[metric.key] ?? 0);
                              return (
                                <td key={b.id} className={val === maxVal ? "best-cell" : ""}>
                                  {val} / 10
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                      {compareBikes.some((b) => b.mileage_kmpl > 0) && (
                        <tr>
                          <td className="metric-col">Mileage</td>
                          {compareBikes.map((b) => {
                            const isBest =
                              b.mileage_kmpl > 0 &&
                              b.mileage_kmpl === bestInCompare((x) => x.mileage_kmpl || 0, "max");
                            return (
                              <td key={b.id} className={isBest ? "best-cell" : ""}>
                                {b.mileage_kmpl > 0 ? `${b.mileage_kmpl} km/l` : "—"}
                              </td>
                            );
                          })}
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  export default Results;

