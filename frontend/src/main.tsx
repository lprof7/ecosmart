import React from "react";
import ReactDOM from "react-dom/client";
import "@/core/i18n/i18n";
import "@/index.css";
import { App } from "@/app/App";

ReactDOM.createRoot(document.getElementById("app")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
