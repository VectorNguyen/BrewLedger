import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router";
import { AppRoutes } from "./App";
import "./styles.css";

const isDemo = import.meta.env.VITE_DEMO_MODE === "1";
const Router = isDemo ? HashRouter : BrowserRouter;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <AppRoutes />
      {isDemo && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 bottom-2 z-50 flex justify-center px-3"
        >
          <span className="rounded-full border border-[#d4af37]/60 bg-black/85 px-3 py-1 text-xs font-medium text-[#f5d76e] shadow-md backdrop-blur">
            Demo Mode · Dữ liệu mẫu (tải lại trang để đặt lại)
          </span>
        </div>
      )}
    </Router>
  </StrictMode>,
);
