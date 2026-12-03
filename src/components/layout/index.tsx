import { ThemedLayout } from "@refinedev/antd";
import type { ReactNode } from "react";
import { Header } from "./header";
import { Title } from "./title";

export const Layout = ({ children }: { children: ReactNode }) => (
  <ThemedLayout Header={Header} Title={Title}>
    <div className="page-container">{children}</div>
  </ThemedLayout>
);
