import { useState } from "react";
import AdminQuestionsPage from "./AdminQuestionsPage";
import AdminStatisticsPage from "./AdminStatisticsPage";
import AdminConfigurationPage from "./AdminConfigurationPage";
import AdminParticipantsPage from "./AdminParticipantsPage";

type PanelView = "participants" | "questions" | "statistics" | "configuration";

export default function AdminPanelPage() {
  const [view, setView] = useState<PanelView>(
    window.location.pathname === "/panel" ? "participants" : "questions",
  );
  return <main className="admin-panel">
    <header className="admin-panel-header">
      <div><p className="eyebrow">Private event administration</p><h1>Administration panel</h1></div>
      <nav aria-label="Administration sections">
        <button className="button button-secondary" onClick={() => setView("participants")}>Participants</button>
        <button className="button button-secondary" onClick={() => setView("questions")}>Questions</button>
        <button className="button button-secondary" onClick={() => setView("statistics")}>Statistics</button>
        <button className="button button-secondary" onClick={() => setView("configuration")}>Configuration</button>
      </nav>
    </header>
    {view === "participants" ? <AdminParticipantsPage /> : view === "questions" ? <AdminQuestionsPage /> : view === "statistics" ? <AdminStatisticsPage /> : <AdminConfigurationPage />}
  </main>;
}
