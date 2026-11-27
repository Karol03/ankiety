import { useEffect, useState } from "react";
import { pl } from "../i18n/pl";

export default function MobileOnlyGuard({ children }: { children: React.ReactNode }) {
  const [mobile, setMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const update = () => setMobile(window.innerWidth <= 768);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return mobile ? <>{children}</> : (
    <main className="card state-card">
      <span className="eyebrow">{pl.state.mobileEyebrow}</span>
      <h1>{pl.state.continueOnMobile}</h1>
      <p className="message">{pl.state.mobileOnly}</p>
    </main>
  );
}
