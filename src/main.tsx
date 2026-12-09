import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { ensureSeeded } from "./db/db";
import { registerSW } from "virtual:pwa-register";
import { initSync } from "./sync/sync";

registerSW({ immediate: true });

ensureSeeded().then(() => {
  initSync();
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
});
