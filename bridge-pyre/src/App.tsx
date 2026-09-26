import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { STAGES } from "@/lib/framework";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import StagePage from "@/pages/StagePage";
import Glossary from "@/pages/Glossary";
import PrintChecklist from "@/pages/PrintChecklist";
import Settings from "@/pages/Settings";

// HashRouter so the built app works on any static host (GitHub Pages, Netlify, a shared drive).
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="stage/:id" element={<StagePage />} />
          {STAGES.map((s) => (
            <Route key={s.id} path={s.toolPath.slice(1)} element={<Navigate to={`/stage/${s.id}`} replace />} />
          ))}
          <Route path="glossary" element={<Glossary />} />
          <Route path="print" element={<PrintChecklist />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
