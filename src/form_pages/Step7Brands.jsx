import "./Step7Brands.css";
import { useMemo, useState } from "react";
import { FiSearch, FiX, FiCheck, FiArrowRight } from "react-icons/fi";
import { INDIAN_BRANDS, formatINR } from "../services/api";

function Step7Brands({ formData, setFormData, onSubmit, isSubmitting = false }) {
  const [searchQuery, setSearchQuery] = useState("");
  const selectedBrands = Array.isArray(formData.preferred_brands)
    ? formData.preferred_brands
    : [];

  const isAnyBrand = selectedBrands.length === 0;

  const filteredBrands = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return INDIAN_BRANDS;
    return INDIAN_BRANDS.filter(
      (b) =>
        b.label.toLowerCase().includes(query) ||
        b.value.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const toggleAnyBrand = () => {
    setFormData((prev) => ({
      ...prev,
      preferred_brands: [],
    }));
  };

  const toggleBrand = (brandValue) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.preferred_brands)
        ? prev.preferred_brands
        : [];
      const exists = current.includes(brandValue);
      return {
        ...prev,
        preferred_brands: exists
          ? current.filter((item) => item !== brandValue)
          : [...current, brandValue],
      };
    });
  };

  return (
    <div className="brands-step">
      <div className="step-header">
        <h2>Preferred Brands</h2>
        <p className="brands-helper">
          Stick to favorites or leave it open on <strong>Any Brand</strong> for the widest data-driven matches.
        </p>
      </div>

      <div className="brands-toolbar">
        <div className="brands-search-box">
          <FiSearch className="brands-search-icon" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Indian motorcycle brands (e.g. Royal Enfield, TVS, KTM)..."
            aria-label="Search motorcycle brands"
          />
          {searchQuery && (
            <button
              type="button"
              className="brands-clear-btn"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <FiX />
            </button>
          )}
        </div>

        <span className="brands-count-pill">
          {isAnyBrand
            ? "Any Brand"
            : `${selectedBrands.length} selected`}
        </span>
      </div>

      <div className="brands-pill-grid">
        <button
          type="button"
          aria-pressed={isAnyBrand}
          className={`brand-pill any-brand-pill ${isAnyBrand ? "active" : ""}`}
          onClick={toggleAnyBrand}
        >
          {isAnyBrand && <FiCheck className="brand-check" aria-hidden="true" />}
          <span>Any Brand</span>
        </button>

        {filteredBrands.map((brand) => {
          const isSelected = selectedBrands.includes(brand.value);
          return (
            <button
              key={brand.value}
              type="button"
              aria-pressed={isSelected}
              className={`brand-pill ${isSelected ? "active" : ""}`}
              onClick={() => toggleBrand(brand.value)}
            >
              {isSelected && <FiCheck className="brand-check" aria-hidden="true" />}
              <span>{brand.label}</span>
            </button>
          );
        })}

        {filteredBrands.length === 0 && (
          <div className="brands-empty-search">
            No brands match “{searchQuery}”.{" "}
            <button type="button" onClick={() => setSearchQuery("")}>
              Reset search
            </button>
          </div>
        )}
      </div>

      <div className="review-snapshot">
        <div className="review-snapshot-title">Quick Preference Snapshot</div>
        <div className="review-chips">
          <span className="review-chip">
            Budget: <strong>{formatINR(formData.budget_inr)}</strong>
          </span>
          <span className="review-chip">
            Height: <strong>{formData.rider_height_cm} cm</strong>
          </span>
          <span className="review-chip">
            Category: <strong>{formData.preferred_category || "Any"}</strong>
          </span>
          <span className="review-chip">
            Posture: <strong>{formData.riding_posture || "Upright"}</strong>
          </span>
          <span className="review-chip">
            Ownership: <strong>{formData.ownership_difficulty}/10</strong>
          </span>
        </div>

        {typeof onSubmit === "function" && (
          <button
            type="button"
            className="brands-submit-cta"
            onClick={onSubmit}
            disabled={isSubmitting}
          >
            <span>{isSubmitting ? "Finding Your Matches..." : "Review & Get My Recommendations"}</span>
            <FiArrowRight aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export default Step7Brands;
