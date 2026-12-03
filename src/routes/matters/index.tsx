import { CaseListPage } from "@/routes/cases/list";
import { CaseShowPage } from "@/routes/cases/show";
import { Route, Routes } from "react-router";

export function MattersPage() {
  return (
    <Routes>
      <Route index element={<CaseListPage />} />
      <Route path=":id" element={<CaseShowPage />} />
    </Routes>
  );
}
