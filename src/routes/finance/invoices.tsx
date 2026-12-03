import { Route, Routes } from "react-router";
import { InvoiceListPage } from "./invoice-list";
import { InvoiceShowPage } from "./invoice-show";

export function InvoicesPage() {
  return (
    <Routes>
      <Route index element={<InvoiceListPage />} />
      <Route path=":id" element={<InvoiceShowPage />} />
    </Routes>
  );
}
