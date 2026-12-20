import "./Step6Ownership.css";
import ElasticSlider from "../components/ElasticSlider/ElasticSlider";

const OWNERSHIP_PRESETS = [
  {
    id: "hassle-free",
    title: "Hassle-Free Daily",
    subtitle: "Wide service network & cheap spares",
    maintenance_score: 9,
    ownership_difficulty: 2,
  },
  {
    id: "balanced",
    title: "Balanced Ownership",
    subtitle: "Reasonable servicing for added thrills",
    maintenance_score: 6,
    ownership_difficulty: 5,
  },
  {
    id: "enthusiast",
    title: "Enthusiast / Import",
    subtitle: "Happy with specialist upkeep & higher bills",
    maintenance_score: 3,
    ownership_difficulty: 8,
  },
];

function getMaintenanceHint(val) {
  if (val >= 8) return "Strong preference for affordable service & easy parts across India.";
  if (val >= 5) return "Okay with periodic specialist servicing for better performance.";
  return "Willing to trade spare-part convenience for unique character or imports.";
}

function getDifficultyHint(val) {
  if (val <= 3) return "Fill it, shut it, ride it — minimal upkeep and forgiving ownership.";
  if (val <= 6) return "Moderate routine care; comfortable with scheduled service intervals.";
  return "Enthusiast-grade upkeep — okay managing premium tires, imports, or heat.";
}

function getDifficultyLabel(val) {
  if (val <= 3) return "Easy to Own";
  if (val <= 6) return "Moderate";
  return "Enthusiast";
}

function Step6Ownership({ formData, setFormData }) {
  const maintenanceScore = Number(formData.maintenance_score ?? 8);
  const ownershipDifficulty = Number(formData.ownership_difficulty ?? 3);

  const applyPreset = (preset) => {
    setFormData((prev) => ({
      ...prev,
      maintenance_score: preset.maintenance_score,
      ownership_difficulty: preset.ownership_difficulty,
    }));
  };

  const isPresetActive = (preset) =>
    maintenanceScore === preset.maintenance_score &&
    ownershipDifficulty === preset.ownership_difficulty;

  return (
    <div className="ownership-step">
      <div className="step-header">
        <h2>Ownership &amp; Maintenance Comfort</h2>
        <p className="ownership-helper">
          Buying the bike is only day one—tell us how easy you want long-term ownership in India to be.
        </p>
      </div>

      <div className="ownership-presets">
        {OWNERSHIP_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`ownership-preset-card ${isPresetActive(preset) ? "active" : ""}`}
            onClick={() => applyPreset(preset)}
          >
            <strong>{preset.title}</strong>
            <span>{preset.subtitle}</span>
          </button>
        ))}
      </div>

      <div className="ownership-sliders">
        <div className="ownership-card accent-violet">
          <div className="ownership-card-top">
            <div>
              <h3>Low Maintenance &amp; Spare Parts Priority</h3>
              <p className="ownership-sub">
                How important are affordable service costs and widespread parts availability in India?
              </p>
            </div>
            <span className="ownership-score-pill">
              {maintenanceScore}
              <small>/10</small>
            </span>
          </div>

          <div className="ownership-slider-wrap">
            <ElasticSlider
              leftIcon={<span className="scale-cap">1</span>}
              rightIcon={<span className="scale-cap">10</span>}
              startingValue={1}
              maxValue={10}
              isStepped
              stepSize={1}
              value={maintenanceScore}
              onChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  maintenance_score: Math.min(10, Math.max(1, Math.round(value))),
                }))
              }
            />
          </div>

          <div className="ownership-scale-labels">
            <span>Flexible on upkeep</span>
            <span>Easy parts everywhere</span>
          </div>

          <p className="ownership-feedback">{getMaintenanceHint(maintenanceScore)}</p>
        </div>

        <div className="ownership-card accent-orange">
          <div className="ownership-card-top">
            <div>
              <h3>Ownership Complexity Comfort</h3>
              <p className="ownership-sub">
                1 = Easiest daily ownership, 10 = Enthusiast / premium import upkeep.
              </p>
            </div>
            <div className="ownership-pill-stack">
              <span className="ownership-score-pill orange">
                {ownershipDifficulty}
                <small>/10</small>
              </span>
              <span className="ownership-tier-tag">{getDifficultyLabel(ownershipDifficulty)}</span>
            </div>
          </div>

          <div className="ownership-slider-wrap">
            <ElasticSlider
              leftIcon={<span className="scale-cap">1</span>}
              rightIcon={<span className="scale-cap">10</span>}
              startingValue={1}
              maxValue={10}
              isStepped
              stepSize={1}
              value={ownershipDifficulty}
              onChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  ownership_difficulty: Math.min(10, Math.max(1, Math.round(value))),
                }))
              }
            />
          </div>

          <div className="ownership-scale-labels">
            <span>1 • Easiest to own</span>
            <span>10 • Enthusiast / Import</span>
          </div>

          <p className="ownership-feedback">{getDifficultyHint(ownershipDifficulty)}</p>
        </div>
      </div>
    </div>
  );
}

export default Step6Ownership;
