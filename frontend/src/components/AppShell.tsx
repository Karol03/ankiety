import type { Account } from "../types/api";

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
      <header>
        <strong>Survey Collection</strong>
        <span>{account.identifier}</span>
        <button onClick={onLogout}>Sign out</button>
      </header>
      {children}
    </div>
  );
}
