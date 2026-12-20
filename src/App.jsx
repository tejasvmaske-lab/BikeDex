import "./App.css";
import { useCallback, useRef, useState } from "react";
import Navbar from "./components/Navbar/Navbar.jsx";
import Hero from "../src/pages/Hero";
import WhyBikeDex from "../src/pages/WhyBikeDex";
import About from "../src/pages/About";
import HowItWorks from "../src/pages/HowItWorks";
import Trust from "../src/pages/Trust";
import Footer from "../src/pages/Footer";
import Questionnaire from "./pages/Questionnaire";
import Compare from "./pages/Compare";

const INITIAL_COMPARE_SLOTS = 3;
const MAX_COMPARE_SLOTS = 5;

function getBikeCompareKey(bike) {
  if (!bike) return "";
  return `${String(bike.brand || "").trim().toLowerCase()}|${String(bike.model || "").trim().toLowerCase()}|${String(bike.category || "").trim().toLowerCase()}`;
}

function createEmptyCompareSlot(id) {
  return { id, bike: null };
}

function App() {
  const [activeTab, setActiveTab] = useState("discover");

  // Lifted Compare state so switching tabs preserves added bikes
  const compareCounterRef = useRef(INITIAL_COMPARE_SLOTS);
  const [compareSlots, setCompareSlots] = useState(() =>
    Array.from({ length: INITIAL_COMPARE_SLOTS }, (_, i) =>
      createEmptyCompareSlot(i + 1)
    )
  );
  const [compareNotice, setCompareNotice] = useState("");

  const selectedCompareCount = compareSlots.filter((s) => s.bike).length;

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSendBikeToCompare = useCallback(
    (bike) => {
      if (!bike) return;
      const incomingKey = getBikeCompareKey(bike);

      setCompareSlots((prev) => {
        const alreadyPresent = prev.some(
          (s) => s.bike && getBikeCompareKey(s.bike) === incomingKey
        );
        if (alreadyPresent) {
          setCompareNotice(`${bike.brand} ${bike.model} is already in your comparison.`);
          return prev;
        }

        const emptyIdx = prev.findIndex((s) => !s.bike);
        if (emptyIdx !== -1) {
          setCompareNotice("");
          return prev.map((s, idx) =>
            idx === emptyIdx ? { ...s, bike } : s
          );
        }

        if (prev.length < MAX_COMPARE_SLOTS) {
          compareCounterRef.current += 1;
          setCompareNotice("");
          return [
            ...prev,
            { id: compareCounterRef.current, bike },
          ];
        }

        setCompareNotice("Comparison is full (max 5 bikes). Remove a bike to add another.");
        return prev;
      });

      handleTabChange("compare");
    },
    [handleTabChange]
  );

  return (
      <div className="bikedex-app">
        <Navbar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          compareCount={selectedCompareCount}
        />

        <main className="bikedex-main">
          {activeTab === "discover" && (
            <>
              <Hero />
              <WhyBikeDex />
              <HowItWorks />
              <Trust />
              <Questionnaire onCompareBike={handleSendBikeToCompare} />
            </>
          )}

          {activeTab === "compare" && (
            <Compare
              slots={compareSlots}
              setSlots={setCompareSlots}
              slotCounterRef={compareCounterRef}
              externalNotice={compareNotice}
              onClearExternalNotice={() => setCompareNotice("")}
            />
          )}

          {activeTab === "about" && (
            <div className="about-tab-view">
              <About />
            </div>
          )}
        </main>

        <Footer />
    </div >
  );
}

export default App;
