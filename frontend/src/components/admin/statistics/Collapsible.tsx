import { useState, type ReactNode } from "react";

export const COLLAPSED_LIMIT = 10;

/** Shows the first 10 items and a toggle that reveals or hides the rest. */
export function useCollapsible<T>(items: T[]) {
  const [expanded, setExpanded] = useState(false);
  const hidden = Math.max(0, items.length - COLLAPSED_LIMIT);
  const visible = expanded ? items : items.slice(0, COLLAPSED_LIMIT);
  const toggle: ReactNode = hidden > 0 ? (
    <button type="button" className="button button-link stats-toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
      {expanded ? "Zwiń" : `Pokaż wszystkie (${items.length})`}
    </button>
  ) : null;
  return { visible, toggle, expanded, setExpanded, hidden };
}
