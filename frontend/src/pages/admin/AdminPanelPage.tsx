import { useState } from "react";
import AdminQuestionsPage from "./AdminQuestionsPage";
import AdminStatisticsPage from "./AdminStatisticsPage";
import AdminConfigurationPage from "./AdminConfigurationPage";
import AdminParticipantsPage from "./AdminParticipantsPage";
import { pl } from "../../i18n/pl";

type PanelView = "participants" | "questions" | "statistics" | "configuration";

export default function AdminPanelPage() {
  const [view, setView] = useState<PanelView>(
    window.location.pathname === "/panel" ? "participants" : "questions",
  );
  return <main className="admin-panel">
    <header className="admin-panel-header">
      <div><p className="eyebrow">{pl.admin.eyebrow}</p><h1>{pl.admin.panel}</h1></div>
      <nav aria-label={pl.admin.sections}>
        <button className="button button-secondary" onClick={() => setView("participants")}>{pl.admin.participants}</button>
        <button className="button button-secondary" onClick={() => setView("questions")}>{pl.admin.questions}</button>
        <button className="button button-secondary" onClick={() => setView("statistics")}>{pl.admin.statistics}</button>
        <button className="button button-secondary" onClick={() => setView("configuration")}>{pl.admin.configuration}</button>
      </nav>
    </header>
    {view === "participants" ? <AdminParticipantsPage /> : view === "questions" ? <AdminQuestionsPage /> : view === "statistics" ? <AdminStatisticsPage /> : <AdminConfigurationPage />}
  </main>;
}
