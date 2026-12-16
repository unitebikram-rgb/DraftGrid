import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import PropTypes from "prop-types";

const AlertContext = createContext(null);

export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error("useAlert must be used within an AlertProvider.");
  }
  return context;
}

export function AlertProvider({ children }) {
  const [alert, setAlert] = useState(null);
  const alertTimeout = useRef(null);

  const dismissAlert = useCallback(() => {
    setAlert(null);
    if (alertTimeout.current !== null) {
      window.clearTimeout(alertTimeout.current);
      alertTimeout.current = null;
    }
  }, []);

  const showAlert = useCallback(
    (message, type) => {
      setAlert({ message, type });
      if (alertTimeout.current !== null) {
        window.clearTimeout(alertTimeout.current);
      }
      alertTimeout.current = window.setTimeout(dismissAlert, 2000);
    },
    [dismissAlert],
  );

  useEffect(
    () => () => {
      if (alertTimeout.current !== null) {
        window.clearTimeout(alertTimeout.current);
      }
    },
    [],
  );

  return (
    <AlertContext.Provider value={{ alert, showAlert, dismissAlert }}>
      {children}
    </AlertContext.Provider>
  );
}

AlertProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export default function Alert() {
  const { alert, dismissAlert } = useAlert();
  if (!alert) {
    return null;
  }

  return (
    <div
      className={`alert alert-${alert.type} alert-dismissible fade show`}
      role="alert"
    >
      <strong>{alert.message}</strong>
      <button
        type="button"
        className="btn-close"
        onClick={dismissAlert}
        aria-label="Close"
      ></button>
    </div>
  );
}
