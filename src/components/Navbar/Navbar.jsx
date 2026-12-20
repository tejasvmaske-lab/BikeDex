import Navbar_Button from "../Navbar_Button/Navbar_Button.jsx";
import BubbleMenu from "../Navbar/BubbleMenu/BubbleMenu.jsx";
import "./Navbar.css";
import { useState } from "react";
import { FiCompass, FiColumns, FiInfo } from "react-icons/fi";

const NAV_ITEMS = [
  { id: "discover", label: "Find Perfect Bike", icon: <FiCompass />, hoverBg: "rgba(82, 39, 255, 0.3)" },
  { id: "compare", label: "Compare", icon: <FiColumns />, hoverBg: "rgba(255, 107, 0, 0.28)" },
  { id: "about", label: "About", icon: <FiInfo />, hoverBg: "rgba(139, 92, 246, 0.3)" },
];

function Navbar({ activeTab = "discover", onTabChange, compareCount = 0 }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleSelect = (e, tabId) => {
    if (e) e.preventDefault();
    if (typeof onTabChange === "function") {
      onTabChange(tabId);
    }
    setIsMenuOpen(false);
  };

  const bubbleItems = NAV_ITEMS.map((item) => ({
    id: item.id,
    label: item.label,
    icon: item.icon,
    badge: item.id === "compare" ? compareCount : 0,
    href: `#${item.id}`,
    ariaLabel: item.label,
    hoverStyles: { bgColor: item.hoverBg, textColor: "#ffffff" },
    onClick: (e) => handleSelect(e, item.id),
  }));

  return (
    <nav className="navbar" aria-label="Primary navigation">
      <div className="navbar-pill">
        <div className="logo" onClick={(e) => handleSelect(e, "home")}>
          <Navbar_Button />
        </div>

        <button
          type="button"
          className="mobile-menu"
          aria-label="Toggle navigation menu"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((prev) => !prev)}
        >
          {isMenuOpen ? "✕" : "☰"}
        </button>

        <BubbleMenu
          isMenuOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          items={bubbleItems}
          activeTab={activeTab}
        />

        <div className="nav-links" role="tablist" aria-label="BikeDex views">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                role="tab"
                aria-selected={isActive}
                className={`nav-tab-link ${isActive ? "active" : ""}`}
                onClick={(e) => handleSelect(e, item.id)}
              >
                <span>{item.label}</span>
                {item.id === "compare" && compareCount > 0 && (
                  <span className="nav-compare-badge">{compareCount}</span>
                )}
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
