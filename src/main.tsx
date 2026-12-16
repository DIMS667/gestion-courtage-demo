import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Home from "@/app/page";
import "@fontsource-variable/inter";
import "@/app/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Home />
  </StrictMode>,
);
