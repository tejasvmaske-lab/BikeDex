import { useState, useRef, useEffect } from "react";
import { gsap } from "gsap";
import { FiChevronRight } from "react-icons/fi";

import "./BubbleMenu.css";

const DEFAULT_ITEMS = [
  {
    id: "discover",
    label: "Find Perfect Bike",
    href: "#discover",
    ariaLabel: "Find Perfect Bike",
  },
  {
    id: "compare",
    label: "Compare",
    href: "#compare",
    ariaLabel: "Compare",
  },
  {
    id: "about",
    label: "About",
    href: "#about",
    ariaLabel: "About",
  },
];

export default function BubbleMenu({
  isMenuOpen,
  onClose,
  items,
  activeTab = "",
  animationEase = "back.out(1.4)",
  animationDuration = 0.36,
  staggerDelay = 0.06,
}) {
  const [isRendered, setIsRendered] = useState(isMenuOpen);
  const panelRef = useRef(null);
  const bubblesRef = useRef([]);
  const labelRefs = useRef([]);

  // Render immediately when opening so GSAP can animate in
  if (isMenuOpen && !isRendered) {
    setIsRendered(true);
  }

  const menuItems = items?.length ? items : DEFAULT_ITEMS;

  useEffect(() => {
    const panel = panelRef.current;
    const bubbles = bubblesRef.current.filter(Boolean);
    const labels = labelRefs.current.filter(Boolean);

    if (!panel || !bubbles.length) return;

    if (isMenuOpen) {
      gsap.killTweensOf([panel, ...bubbles, ...labels]);
      gsap.fromTo(
        panel,
        { opacity: 0, y: -12, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.24, ease: "power2.out" }
      );
      gsap.set(bubbles, { opacity: 0, y: 12, scale: 0.95 });
      gsap.set(labels, { opacity: 0, x: -6 });

      bubbles.forEach((bubble, i) => {
        const delay = 0.05 + i * staggerDelay;
        gsap.to(bubble, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: animationDuration,
          delay,
          ease: animationEase,
        });
        if (labels[i]) {
          gsap.to(labels[i], {
            opacity: 1,
            x: 0,
            duration: 0.26,
            delay: delay + 0.04,
            ease: "power2.out",
          });
        }
      });
    } else if (isRendered) {
      gsap.killTweensOf([panel, ...bubbles, ...labels]);
      gsap.to(bubbles, {
        opacity: 0,
        y: -8,
        scale: 0.96,
        duration: 0.16,
        stagger: 0.03,
        ease: "power2.in",
      });
      gsap.to(panel, {
        opacity: 0,
        y: -10,
        scale: 0.97,
        duration: 0.2,
        delay: 0.04,
        ease: "power2.in",
        onComplete: () => {
          setIsRendered(false);
        },
      });
    }
  }, [isMenuOpen, isRendered, animationEase, animationDuration, staggerDelay]);

  if (!isRendered) return null;

  return (
    <>
      <div
        className={`bubble-backdrop ${isMenuOpen ? "open" : ""}`}
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className="bubble-menu-items"
        aria-hidden={!isMenuOpen}
      >
        <ul className="pill-list" role="menu" aria-label="Menu links">
          {menuItems.map((item, idx) => {
            const isActive = item.id ? activeTab === item.id : false;
            return (
              <li key={item.id || item.label || idx} role="none" className="pill-col">
                <a
                  role="menuitem"
                  href={item.href}
                  aria-label={item.ariaLabel || item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={`pill-link ${isActive ? "active" : ""}`}
                  style={{
                    "--hover-bg": item.hoverStyles?.bgColor || "rgba(82, 39, 255, 0.28)",
                    "--hover-color": item.hoverStyles?.textColor || "#ffffff",
                  }}
                  onClick={item.onClick}
                  ref={(el) => {
                    bubblesRef.current[idx] = el;
                  }}
                >
                  <span
                    className="pill-label"
                    ref={(el) => {
                      labelRefs.current[idx] = el;
                    }}
                  >
                    {item.icon && (
                      <span className="pill-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                    )}
                    <span className="pill-text">{item.label}</span>
                    {item.badge > 0 && (
                      <span className="pill-badge">{item.badge}</span>
                    )}
                  </span>
                  <FiChevronRight className="pill-chevron" aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
