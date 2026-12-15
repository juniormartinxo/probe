import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import "./index.css";
import { ProcessesPage } from "./pages/processes-page";
import { ProcessPage } from "./pages/process-page";
import { SettingsPage } from "./pages/settings-page";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProcessesPage />} />
        <Route path="/processes/:id" element={<ProcessPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
