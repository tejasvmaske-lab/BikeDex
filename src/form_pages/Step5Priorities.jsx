import "./Step5Priorities.css";
import ElasticSlider from "../components/ElasticSlider/ElasticSlider";

const PRIORITY_FIELDS = [
  {
    key: "city_score",
    label: "City Agility & Traffic",
    hint: "Easy filtering, light clutch, and nimble handling in daily traffic.",
    accent: "violet",
  },
  {
    key: "highway_score",
    label: "Highway Performance",
    hint: "Overtaking punch, stability, and relaxed triple-digit cruising.",
    accent: "orange",
  },
  {
    key: "touring_score",
    label: "Long-Distance Touring",
    hint: "Range, comfort, luggage readiness, and sustained highway stamina.",
    accent: "violet",
  },
  {
    key: "offroad_score",
    label: "Off-Road Capability",
    hint: "Ground clearance, suspension travel, and rough-road confidence.",
    accent: "green",
  },
  {
    key: "beginner_friendly",
    label: "Beginner Friendliness",
    hint: "Forgiving throttle, manageable weight, and approachable seat height.",
    accent: "blue",
  },
  {
    key: "pillion_comfort_score",
    label: "Pillion Comfort",
    hint: "Spacious rear seat, grab rails, and passenger-friendly suspension.",
    accent: "orange",
  },
];

function getLevelTag(value) {
  if (value <= 3) return "Low";
  if (value <= 6) return "Balanced";
  if (value <= 8) return "High";
  return "Essential";
}

function Step5Priorities({ formData, setFormData }) {
  const priorities = formData.priorities || {};

  const updatePriority = (key, rawValue) => {
    const clamped = Math.min(10, Math.max(1, Math.round(rawValue)));
    setFormData((prev) => ({
      ...prev,
      priorities: {
        ...prev.priorities,
        [key]: clamped,
      },
    }));
  };

  return (
    <div className="priorities-step">
      <div className="step-header">
        <h2>Rate Your Riding Priorities</h2>
        <p className="priorities-helper">
          Drag each slider from <strong>1</strong> (not critical) to <strong>10</strong> (must-have) so BikeDex scores bikes around what matters most to you.
        </p>
      </div>

      <div className="priorities-grid">
        {PRIORITY_FIELDS.map((field) => {
          const val = Number(priorities[field.key] ?? 5);
          return (
            <div className={`priority-card accent-${field.accent}`} key={field.key}>
              <div className="priority-top">
                <span className="priority-label">{field.label}</span>
                <div className="priority-value-group">
                  <span className="priority-level">{getLevelTag(val)}</span>
                  <span className="priority-badge">
                    {val}
                    <small>/10</small>
                  </span>
                </div>
              </div>

              <div className="priority-slider-wrap">
                <ElasticSlider
                  leftIcon={<span className="scale-cap">1</span>}
                  rightIcon={<span className="scale-cap">10</span>}
                  startingValue={1}
                  maxValue={10}
                  isStepped
                  stepSize={1}
                  value={val}
                  onChange={(value) => updatePriority(field.key, value)}
                />
              </div>

              <p className="priority-hint">{field.hint}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Step5Priorities;
