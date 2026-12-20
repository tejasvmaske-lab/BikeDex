import Navbar_Button from "../Navbar_Button/Navbar_Button.jsx";
import BubbleMenu from "../Navbar/BubbleMenu/BubbleMenu.jsx";
import "./Navbar.css";
import { useState } from "react";

  const NAV_ITEMS = [
    { id: "discover", label: "Discover" },
    { id: "compare", label: "Compare" },
    { id: "about", label: "About" },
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

        const bubbleItems = [
          {
            label: "discover",
            href: "#discover",
            ariaLabel: "Discover",
            rotation: -6,
            hoverStyles: { bgColor: "#5227FF", textColor: "#ffffff" },
            onClick: (e) => handleSelect(e, "discover"),
          },
          {
            label: "compare",
            href: "#compare",
            ariaLabel: "Compare",
            rotation: 6,
            hoverStyles: { bgColor: "#ff6b00", textColor: "#ffffff" },
            onClick: (e) => handleSelect(e, "compare"),
          },
          {
            label: "about",
            href: "#about",
            ariaLabel: "About",
            rotation: -4,
            hoverStyles: { bgColor: "#8b5cf6", textColor: "#ffffff" },
            onClick: (e) => handleSelect(e, "about"),
          },
        ];

        return (
            <nav className="navbar" aria-label="Primary navigation">
              <div className="navbar-pill">
                  <div className="logo" onClick={(e) => handleSelect(e, "discover")}>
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

                <BubbleMenu isMenuOpen={isMenuOpen} items={bubbleItems} />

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
