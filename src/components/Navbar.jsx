import React from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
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

  const handleThemeToggle = () => {
    const nextMode = !darkMode;
    toggleTheme();
    showAlert(`${nextMode ? "Dark" : "Light"} mode enabled.`, "warning");
  };

  return (
    <nav className="navbar md:navbar-expand bg-1">
      <div className="container-fluid">
        <Link className="navbar-brand" to="/">
          {brand}
        </Link>
        <div className="navbar-actions">
          <ThemeToggleButton
            darkMode={darkMode}
            onClick={handleThemeToggle}
            className="mobile-theme-toggle"
          />
          <button
            className="btn-icon navbar-toggler"
            type="button"
            data-bs-toggle="drawer"
            data-bs-target="#navbarDrawer"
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
        <dialog
          className="drawer drawer-end"
          id="navbarDrawer"
          aria-labelledby="navbarDrawerLabel"
        >
          <div className="drawer-header">
            <h5 className="drawer-title" id="navbarDrawerLabel">
              Menu
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="drawer"
              aria-label="Close"
            ></button>
          </div>
          <div className="drawer-body mb-2 md:mb-0">
            <ul className="nav navbar-nav me-auto">
              <li className="nav-item">
                <Link className="nav-link active" aria-current="page" to="/">
                  Home
                </Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/about">
                  {aboutText}
                </Link>
              </li>
            </ul>
            <ThemeToggleButton
              darkMode={darkMode}
              onClick={handleThemeToggle}
              className="desktop-theme-toggle"
            />
          </div>
        </dialog>
      </div>
    </nav>
  );
}

Navbar.propTypes = {
  brand: PropTypes.string.isRequired,
  aboutText: PropTypes.string.isRequired,
};
