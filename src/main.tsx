import "@ant-design/v5-patch-for-react-19";
import "@refinedev/antd/dist/reset.css";
import { I18nProvider } from "@/i18n";
import { Spin } from "antd";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider
      fallback={
        <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
          <Spin size="large" />
        </div>
      }
    >
      <App />
    </I18nProvider>
  </StrictMode>,
);
