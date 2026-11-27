import type { Account } from "../types/api";
import { pl } from "../i18n/pl";

export default function AppShell({
  account,
  onLogout,
  children,
}: {
  account: Account;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">SC</span>
          <div className="brand-copy">
            <span className="eyebrow">{pl.auth.eyebrow}</span>
            <strong className="brand-name">Anonimowa ankieta</strong>
          </div>
        </div>
        <div className="header-actions">
          <span className="account-id">{account.identifier}</span>
          <button className="button button-ghost" onClick={onLogout}>Wyloguj się</button>
        </div>
      </header>
      {children}
    </div>
  );
}
