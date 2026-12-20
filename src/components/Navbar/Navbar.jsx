import Navbar_Button from "../Navbar_Button/Navbar_Button.jsx";
import BubbleMenu from "../Navbar/BubbleMenu/BubbleMenu.jsx";
import "./Navbar.css";
import { useState } from "react";

function Navbar() {

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const scrollToSection = (e, id) => {
    e.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setIsMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="navbar-pill">
        <div className="logo">
          <Navbar_Button />
        </div>
        <div
          className="mobile-menu"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? "✕" : "☰"}
        </div>

        <BubbleMenu isMenuOpen={isMenuOpen} />
        <div className="nav-links">
          <a href="#questionnaire" onClick={(e) => scrollToSection(e, "questionnaire")}>Discover</a>
          <a href="#compare" onClick={(e) => scrollToSection(e, "compare")}>Compare</a>
          <a href="#">About</a>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
