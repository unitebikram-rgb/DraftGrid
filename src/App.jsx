import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";
import About from "./components/About";
import DarkMode from "./components/DarkMode";
import Navbar from "./components/Navbar";
import TextForm from "./components/TextForm";
import Alert, { AlertProvider, useAlert } from "./components/Alert";

function AppContent() {
  const { showAlert } = useAlert();

  return (
    <>
      <Navbar brand="DraftGrid" className="navbar-brand" />
      <Alert />
      <div className="container">
        <Routes>
          <Route
            exact path="/"
            element={
              <TextForm heading="Your text, refined." showAlert={showAlert} />
            }
          />
          <Route exact path="/about" element={<About />} />
        </Routes>
      </div>
    </>
  );
}

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <DarkMode>
        <AlertProvider>
          <AppContent />
        </AlertProvider>
      </DarkMode>
    </BrowserRouter>
  );
}

export default App;
