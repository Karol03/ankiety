import { useEffect, useState } from "react";
import AppShell from "./components/AppShell";
import MobileOnlyGuard from "./components/MobileOnlyGuard";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import SurveyPage from "./pages/survey/SurveyPage";
import AdminPanelPage from "./pages/admin/AdminPanelPage";
import { ensureAuthCsrf, getRegistrationStatus, login, logout, me, register } from "./services/authClient";
import type { Account, Progress } from "./types/api";
import { pl } from "./i18n/pl";

export function isPanelRoute(pathname: string) {
  return pathname === "/panel" || pathname.startsWith("/panel/");
}

export const REGISTRATION_PATH = "/rejestracja";

export function isRegistrationRoute(pathname: string) {
  return pathname === REGISTRATION_PATH || pathname === `${REGISTRATION_PATH}/`;
}

function navigate(path: string, replace = false) {
  if (window.location.pathname === path) return;
  if (replace) window.history.replaceState(null, "", path);
  else window.history.pushState(null, "", path);
}

export default function App() {
  const [account, setAccount] = useState<Account | null>(null);
  const [next, setNext] = useState<Progress | null>(null);
  // /rejestracja opens straight on the registration form.
  const [registering, setRegistering] = useState(() => isRegistrationRoute(window.location.pathname));
  const [admin, setAdmin] = useState(false);
  const [closedMessage, setClosedMessage] = useState<string | null>(null);

  useEffect(() => {
    ensureAuthCsrf().then(() => me()).then((state) => { setAccount(state.account); setNext(state.next); }).catch(() => undefined);
    if (isRegistrationRoute(window.location.pathname)) {
      getRegistrationStatus()
        .then((status) => { if (!status.open) setClosedMessage(status.message); })
        .catch(() => undefined);
    }
    // Browser back / forward between the sign-in and registration forms.
    const onPopState = () => {
      setRegistering(isRegistrationRoute(window.location.pathname));
      setClosedMessage(null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  async function signIn(identifier: string, password: string) {
    const state = await login(identifier, password); setAccount(state.account); setNext(state.next);
  }
  async function signUp(name: string, identifier: string, password: string) {
    await register(name, identifier, password); await signIn(identifier, password);
    setRegistering(false);
    if (isRegistrationRoute(window.location.pathname)) navigate("/", true);
  }
  async function openRegistration() {
    // Check on click so an admin opening or closing registration is never stale.
    const status = await getRegistrationStatus().catch(() => null);
    if (status && !status.open) {
      setClosedMessage(status.message);
      return;
    }
    setClosedMessage(null);
    setRegistering(true);
    navigate(REGISTRATION_PATH);
  }
  function backToSignIn() {
    setClosedMessage(null);
    setRegistering(false);
    if (isRegistrationRoute(window.location.pathname)) navigate("/");
  }
  async function signOut() { await logout(); setAccount(null); setNext(null); }
  const panelRoute = isPanelRoute(window.location.pathname);
  const authenticationFlow = registering ? <RegisterPage onRegister={signUp} onBack={backToSignIn} closedMessage={closedMessage} onClosed={setClosedMessage} /> : <LoginPage onLogin={signIn} onRegister={openRegistration} registrationClosedMessage={closedMessage} />;
  if (!account) return panelRoute ? authenticationFlow : <MobileOnlyGuard>{authenticationFlow}</MobileOnlyGuard>;
  return <AppShell account={account} onLogout={signOut}>
    {account.role === "administrator" ? (
      <>
        <div className="role-switcher">
          <button className="button button-secondary" onClick={() => {
            if (panelRoute) {
              window.location.href = "/";
            } else {
              setAdmin(!admin);
            }
          }}>
            {panelRoute || admin ? "Wróć do ankiety" : "Otwórz administrację"}
          </button>
        </div>
        {panelRoute || admin ? <AdminPanelPage /> : <SurveyPage initial={next!} />}
      </>
    ) : <MobileOnlyGuard><SurveyPage initial={next!} /></MobileOnlyGuard>}
  </AppShell>;
}
