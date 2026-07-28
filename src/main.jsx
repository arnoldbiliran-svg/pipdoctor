import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import StartupError from "./components/StartupError.jsx";
import { validatePairDomainIntegrity } from "./data/validatePairs.js";
import { pairMeta, demoPairs } from "./data/pairs.js";
import "./index.css";

const domainCheck = validatePairDomainIntegrity(pairMeta, demoPairs);

if (!domainCheck.valid) {
  console.error("PipDoctor startup domain validation failed:", domainCheck.errors);
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {domainCheck.valid ? <App /> : <StartupError errors={domainCheck.errors} />}
  </React.StrictMode>
);
