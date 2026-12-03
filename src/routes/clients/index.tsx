import { Route, Routes } from "react-router";
import { ClientListPage } from "./list";
import { ClientShowPage } from "./show";

export function ClientsPage() {
  return (
    <Routes>
      <Route index element={<ClientListPage />} />
      <Route path=":id" element={<ClientShowPage />} />
    </Routes>
  );
}
