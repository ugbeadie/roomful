import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ExportView from "./pages/ExportView";
import { ErrorBoundary } from "./components/ErrorBoundary";
import App from "./App";

// Self-hosted so a cold offline launch still renders in the real faces.
// The full-subset entries carry unicode-range; the per-subset ones do not, and
// ₦ (U+20A6) lives in latin-ext, so mixing them would break every price.
import "@fontsource/fraunces/latin-700.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";

import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/r/:roomId" element={<App />} />
          <Route path="/r/:roomId/:itemId" element={<App />} />
          <Route path="/export" element={<ExportView />} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
