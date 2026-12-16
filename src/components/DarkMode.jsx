import React, { createContext, useContext, useEffect, useState } from "react";
import PropTypes from "prop-types";

const DarkModeContext = createContext({
  darkMode: false,
  toggleTheme: () => {},
});

export function useDarkMode() {
  return useContext(DarkModeContext);
}

export default function DarkMode({ children }) {
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark"
  );

  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const toggleTheme = () => {
    setDarkMode((previous) => !previous);
  };

  return (
    <DarkModeContext.Provider value={{ darkMode, toggleTheme }}>
      <div className={darkMode ? "app dark-mode" : "app"}>
        {children}
      </div>
    </DarkModeContext.Provider>
  );
}

DarkMode.propTypes = {
  children: PropTypes.node.isRequired,
};
