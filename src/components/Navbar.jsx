import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link, useLocation } from "react-router-dom";
import { useDarkMode } from "./DarkMode";
import { useAlert } from "./Alert";

function ThemeToggleButton({ darkMode, onClick, className }) {
  return (
    <button
      type="button"
      className={`btn btn-outline-secondary btn-icon theme-toggle-button ${className}`}
      onClick={onClick}
      aria-pressed={darkMode}
      aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
      title={darkMode ? "Light mode" : "Dark mode"}
    >
      {darkMode ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.42 1.42M11.53 11.53l1.42 1.42M12.95 3.05l-1.42 1.42M4.47 11.53l-1.42-1.42" />
        </svg>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7Z" />
        </svg>
      )}
    </button>
  );
}

ThemeToggleButton.propTypes = {
  darkMode: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
  className: PropTypes.string.isRequired,
};

export default function Navbar({
  brand = "Set Brand Here",
  aboutText = "About",
}) {
  const { darkMode, toggleTheme } = useDarkMode();
  const { showAlert } = useAlert();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const drawerRef = useRef(null);

  const handleThemeToggle = () => {
    const nextMode = !darkMode;
    toggleTheme();
    showAlert(`${nextMode ? "Dark" : "Light"} mode enabled.`, "warning");
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!isMenuOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMenu();
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) {
        return;
      }

      const focusableElements = Array.from(
        drawerRef.current.querySelectorAll('a[href], button:not([disabled])'),
      ).filter(
        (element) =>
          element.tabIndex >= 0 && getComputedStyle(element).display !== "none",
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement?.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <nav className="navbar md:navbar-expand bg-1">
      <div className="container-fluid">
        <Link className="navbar-brand" to="/">
          {brand}
        </Link>
        <div className="navbar-actions">
          <div className="desktop-nav-items" aria-label="Main navigation">
            <Link
              className={
                location.pathname === "/"
                  ? "desktop-nav-link active"
                  : "desktop-nav-link"
              }
              aria-current={location.pathname === "/" ? "page" : undefined}
              to="/"
            >
              Home
            </Link>
            <Link
              className={
                location.pathname === "/about"
                  ? "desktop-nav-link active"
                  : "desktop-nav-link"
              }
              aria-current={
                location.pathname === "/about" ? "page" : undefined
              }
              to="/about"
            >
              {aboutText}
            </Link>
            <ThemeToggleButton
              darkMode={darkMode}
              onClick={handleThemeToggle}
              className="desktop-theme-toggle"
            />
          </div>
          <ThemeToggleButton
            darkMode={darkMode}
            onClick={handleThemeToggle}
            className="mobile-theme-toggle"
          />
          <button
            className="btn-icon navbar-toggler"
            type="button"
            onClick={() => setIsMenuOpen(true)}
            ref={menuButtonRef}
            aria-expanded={isMenuOpen}
            aria-controls="navbarDrawer"
            aria-label="Toggle navigation"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3 5h14M3 10h14M3 15h14" />
            </svg>
          </button>
        </div>
        <div
          className={`mobile-drawer-backdrop${isMenuOpen ? " is-open" : ""}`}
          onClick={closeMenu}
          aria-hidden={!isMenuOpen}
          inert={!isMenuOpen}
        >
          <div
            className="mobile-drawer-panel"
            id="navbarDrawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="navbarDrawerLabel"
            ref={drawerRef}
            onClick={(event) => event.stopPropagation()}
            tabIndex={-1}
          >
            <div className="mobile-drawer-header">
              <h2 id="navbarDrawerLabel">Menu</h2>
              <button
                type="button"
                className="mobile-drawer-close"
                onClick={closeMenu}
                ref={closeButtonRef}
                aria-label="Close menu"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="m4 4 10 10M14 4 4 14" />
                </svg>
              </button>
            </div>
            <nav aria-label="Main navigation">
              <ul className="mobile-drawer-links">
                <li>
                  <Link
                    className={
                      location.pathname === "/"
                        ? "mobile-drawer-link active"
                        : "mobile-drawer-link"
                    }
                    aria-current={location.pathname === "/" ? "page" : undefined}
                    onClick={closeMenu}
                    tabIndex={isMenuOpen ? 0 : -1}
                    to="/"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    className={
                      location.pathname === "/about"
                        ? "mobile-drawer-link active"
                        : "mobile-drawer-link"
                    }
                    aria-current={
                      location.pathname === "/about" ? "page" : undefined
                    }
                    onClick={closeMenu}
                    tabIndex={isMenuOpen ? 0 : -1}
                    to="/about"
                  >
                    {aboutText}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </nav>
  );
}

Navbar.propTypes = {
  brand: PropTypes.string.isRequired,
  aboutText: PropTypes.string.isRequired,
};
