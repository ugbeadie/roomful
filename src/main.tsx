import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ExportView from "./screens/ExportView";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/r/:roomId" element={<App />} />
        <Route path="/r/:roomId/:itemId" element={<App />} />
        <Route path="/export" element={<ExportView />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
