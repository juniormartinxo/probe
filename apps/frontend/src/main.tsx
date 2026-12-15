import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import "./index.css";
import { RouteErrorBoundary } from "./components/error-boundary";
import { NotFoundPage } from "./pages/not-found-page";
import { ProcessesPage } from "./pages/processes-page";
import { ProcessPage } from "./pages/process-page";
import { SettingsPage } from "./pages/settings-page";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <RouteErrorBoundary>
        <Routes>
          <Route path="/" element={<ProcessesPage />} />
          <Route path="/processes/:id" element={<ProcessPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </RouteErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
