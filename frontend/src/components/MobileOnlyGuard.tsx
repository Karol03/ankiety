import { useEffect, useState } from "react";

export default function MobileOnlyGuard({ children }: { children: React.ReactNode }) {
  const [mobile, setMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const update = () => setMobile(window.innerWidth <= 768);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return mobile ? <>{children}</> : <main className="card">This participant panel is available on mobile devices only.</main>;
}
