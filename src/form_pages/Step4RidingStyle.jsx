import "./Step4RidingStyle.css";
import { POSTURE_OPTIONS, CATEGORY_OPTIONS } from "../services/api";

function Step4RidingStyle({ formData, setFormData }) {
  const selectedPosture = formData.riding_posture || "Upright";
  const selectedCategory = formData.preferred_category || "Any";

  return (
    <div className="riding-style-step">
      <div className="step-header">
        <h2>Riding Posture &amp; Category</h2>
        <p className="ride-helper">
          Choose the stance that feels natural and the motorcycle style you lean toward.
        </p>
      </div>

      <div className="ride-section">
        <div className="ride-section-label">
          <span>Preferred Riding Posture</span>
          <span className="ride-selected-pill">{selectedPosture}</span>
        </div>

        <div className="posture-grid">
          {POSTURE_OPTIONS.map((option) => {
            const isActive = selectedPosture === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                className={`ride-card ${isActive ? "active" : ""}`}
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    riding_posture: option.value,
                  }))
                }
              >
                <span className="ride-card-icon" aria-hidden="true">
                  {option.icon}
                </span>
                <strong className="ride-card-title">{option.title}</strong>
                <span className="ride-card-subtitle">{option.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="ride-section">
        <div className="ride-section-label">
          <span>Preferred Category</span>
          <span className="ride-selected-pill orange">
            {selectedCategory === "Any" ? "All Categories" : selectedCategory}
          </span>
        </div>

        <div className="category-grid">
          {CATEGORY_OPTIONS.map((cat) => {
            const isActive = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                aria-pressed={isActive}
                className={`category-card ${isActive ? "active" : ""}`}
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    preferred_category: cat.value,
                  }))
                }
              >
                <span className="category-name">{cat.label}</span>
                <span className="category-hint">{cat.hint}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Step4RidingStyle;
