import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { configureReactWorkers } from "@moyarich/moyaforge-monaco/workers/configureReactWorkers";
import "./styles.css";
import { App } from "./App";
configureReactWorkers();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
