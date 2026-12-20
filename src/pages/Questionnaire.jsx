import "./Questionnaire.css";
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

import Stepper, { Step } from "../components/Stepper/Stepper";
import Step1AboutYou from "../form_pages/Step1AboutYou";
import Step2Budget from "../form_pages/Step2Budget";
import Step3Usage from "../form_pages/Step3Usage";
import Step4RidingStyle from "../form_pages/Step4RidingStyle";
import Step5Priorities from "../form_pages/Step5Priorities";
import Step6Ownership from "../form_pages/Step6Ownership";
import Step7Brands from "../form_pages/Step7Brands";
import Results from "./Results";

import {
  buildRecommendationPayload,
  buildRelaxedFormData,
  fetchRecommendations,
} from "../services/api";

const STEP_LABELS = [
  "About You",
  "Budget",
  "Usage",
  "Riding Style",
  "Priorities",
  "Ownership",
  "Brands",
];

const INITIAL_FORM_DATA = {
  rider_height_cm: 170,
  rider_weight_kg: 70,
  experience: "beginner",

  budget_inr: 160000,

  usage: [],

  riding_posture: "Upright",
  preferred_category: "Any",

  priorities: {
    city_score: 7,
    highway_score: 6,
    touring_score: 5,
    offroad_score: 3,
    beginner_friendly: 8,
    pillion_comfort_score: 6,
  },

  maintenance_score: 8,
  ownership_difficulty: 3,

  preferred_brands: [],
};

const MATCHING_MESSAGES = [
  "Analyzing your ergonomics & budget ceiling…",
  "Comparing 290+ Indian motorcycles…",
  "Scoring riding posture, priorities & ownership ease…",
  "Finalizing your top BikeDex matches…",
];

  function Questionnaire({ onCompareBike }) {
    const sectionRef = useRef(null);
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);
    const [lastStep, setLastStep] = useState(1);
    const [stepperSessionKey, setStepperSessionKey] = useState(0);

    // View state: "form" | "loading" | "results"
    const [view, setView] = useState("form");
    const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);
    const [results, setResults] = useState([]);
    const [apiMessage, setApiMessage] = useState("");
    const [apiError, setApiError] = useState(null);
    const [dataSource, setDataSource] = useState("api");

    const scrollToSection = () => {
      if (sectionRef.current) {
        sectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

    const validateStep = (currentStep, targetStep) => {
      if (targetStep <= currentStep) return { valid: true };

      if (currentStep === 1) {
        if (!formData.rider_height_cm || formData.rider_height_cm < 140 || formData.rider_height_cm > 210) {
          return { valid: false, message: "Please set a valid rider height between 140 cm and 210 cm." };
        }
        if (!formData.experience) {
          return { valid: false, message: "Please choose your riding experience level." };
        }
      }

      if (currentStep === 2) {
        if (!formData.budget_inr || formData.budget_inr < 40000) {
          return { valid: false, message: "Please select a budget of at least ₹40,000." };
        }
      }

      if (currentStep === 4) {
        if (!formData.riding_posture) {
          return { valid: false, message: "Please choose your preferred riding posture." };
        }
        if (!formData.preferred_category) {
          return { valid: false, message: "Please select a preferred category (or Any)." };
        }
      }

      return { valid: true };
    };

    const runMatching = async (targetFormData = formData) => {
      setView("loading");
      setLoadingMsgIndex(0);
      setApiError(null);
      setApiMessage("");
      scrollToSection();

      const interval = setInterval(() => {
        setLoadingMsgIndex((prev) =>
          prev < MATCHING_MESSAGES.length - 1 ? prev + 1 : prev
        );
      }, 320);

      const payload = buildRecommendationPayload(targetFormData);
      const minDelayPromise = new Promise((resolve) => setTimeout(resolve, 1150));

      try {
        const [response] = await Promise.all([
          fetchRecommendations(payload),
          minDelayPromise,
        ]);

        setResults(response.results || []);
        setApiMessage(response.message || "");
        setDataSource(response.source || "api");
      } catch (error) {
        await minDelayPromise;
        console.error("Failed to fetch recommendations:", error);
        setResults([]);
        setApiError(
          error?.message ||
          "Could not connect to the BikeDex ML backend. Please make sure the server is running and try again."
        );
      } finally {
        clearInterval(interval);
        setView("results");
      }
    };

    const handleEditPreferences = () => {
      setStepperSessionKey((prev) => prev + 1);
      setView("form");
      scrollToSection();
    };

    const handleRelaxFilters = () => {
      const relaxed = buildRelaxedFormData(formData);
      setFormData(relaxed);
      runMatching(relaxed);
    };

    return (
      <section
        id="questionnaire"
        ref={sectionRef}
        className={`questionnaire ${view === "results" ? "showing-results" : ""}`}
      >
        <AnimatePresence mode="wait">
          {view === "form" && (
            <motion.div
              key={`form-${stepperSessionKey}`}
              className="questionnaire-shell"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.35 }}
            >
              <div className="questionnaire-intro">
                <span className="questionnaire-eyebrow">BikeDex Finder</span>
                <h2>Build Your Rider Profile</h2>
                <p>
                  Seven quick steps to match Indian motorcycles to your height, budget, posture, and everyday priorities.
                </p>
              </div>

              <Stepper
                className="bikedex-stepper"
                initialStep={lastStep}
                stepLabels={STEP_LABELS}
                onStepChange={(step) => setLastStep(step)}
                onBeforeStepChange={validateStep}
                onFinalStepCompleted={() => runMatching(formData)}
                backButtonText="Previous"
                nextButtonText="Next"
                completeButtonText="Review & Get My Recommendations"
              >
                <Step>
                  <Step1AboutYou formData={formData} setFormData={setFormData} />
                </Step>

                <Step>
                  <Step2Budget formData={formData} setFormData={setFormData} />
                </Step>

                <Step>
                  <Step3Usage formData={formData} setFormData={setFormData} />
                </Step>

                <Step>
                  <Step4RidingStyle formData={formData} setFormData={setFormData} />
                </Step>

                <Step>
                  <Step5Priorities formData={formData} setFormData={setFormData} />
                </Step>

                <Step>
                  <Step6Ownership formData={formData} setFormData={setFormData} />
                </Step>

                <Step>
                  <Step7Brands
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={() => runMatching(formData)}
                    isSubmitting={view === "loading"}
                  />
                </Step>
              </Stepper>
            </motion.div>
          )}

          {view === "loading" && (
            <motion.div
              key="loading"
              className="matching-loader-card"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.35 }}
              role="status"
              aria-live="polite"
            >
              <div className="matching-orb">
                <div className="matching-ring" />
                <div className="matching-ring inner" />
                <span className="matching-core">BD</span>
              </div>

              <h3>Matching Your Perfect Ride</h3>
              <p className="matching-status">{MATCHING_MESSAGES[loadingMsgIndex]}</p>

              <div className="matching-progress-bar">
                <motion.div
                  className="matching-progress-fill"
                  initial={{ width: "8%" }}
                  animate={{ width: `${((loadingMsgIndex + 1) / MATCHING_MESSAGES.length) * 100}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>
            </motion.div>
          )}

          {view === "results" && (
            <motion.div
              key="results"
              className="results-shell"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4 }}
            >
              <Results
                results={results}
                formData={formData}
                source={dataSource}
                error={apiError}
                emptyMessage={apiMessage}
                onRetry={() => runMatching(formData)}
                onEditPreferences={handleEditPreferences}
                onRelaxFilters={handleRelaxFilters}
                onCompareBike={onCompareBike}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    );
  }

  export default Questionnaire;
