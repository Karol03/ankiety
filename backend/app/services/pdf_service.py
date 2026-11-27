from __future__ import annotations

import html
from typing import Any


def _distribution(summary: dict[str, Any]) -> str:
    distribution = summary.get("distribution")
    if not distribution:
        return ""
    rows = "".join(
        f"<tr><td>{html.escape(str(label))}</td><td>{count}</td></tr>"
        for label, count in distribution.items()
    )
    maximum = max(distribution.values(), default=0)
    bars = "".join(
        f"<div class='bar-row'><span>{html.escape(str(label))}</span><div class='bar' style='width:{(count / maximum * 100) if maximum else 0:.1f}%'></div><strong>{count}</strong></div>"
        for label, count in distribution.items()
    )
    return f"<div class='chart'>{bars}</div><table><thead><tr><th>Odpowiedź</th><th>Liczba</th></tr></thead><tbody>{rows}</tbody></table>"


def render_html(snapshot: dict[str, Any], narrative: dict[str, Any]) -> str:
    headline = snapshot["headline"]
    kind_labels = {"text": "Tekst", "number": "Liczba", "choice": "Wybór", "list-choose": "Lista wyboru", "scale": "Skala"}
    cards = "".join(
        f"<div class='metric'><span>{html.escape(label)}</span><strong>{html.escape(str(value))}</strong></div>"
        for label, value in (
            ("Zaproszeni", headline.get("invited_count", 0)),
            ("Odpowiedzi", headline.get("submission_count", 0)),
            ("Ukończone", headline.get("completed_count", 0)),
            ("Wskaźnik ukończenia", f"{headline.get('completion_rate', 0) * 100:.1f}%" if headline.get("completion_rate") is not None else "Niedostępny"),
        )
    )
    sections = []
    for summary in snapshot["question_summaries"]:
        details = ""
        if summary["kind"] == "number":
            numeric = summary.get("numeric", {})
            if summary.get("by_unit"):
                details = "".join(
                    f"<p>{html.escape(unit)}: {stats.get('count', 0)} odpowiedzi · "
                    f"min. {stats.get('minimum', '—')} · maks. {stats.get('maximum', '—')} · "
                    f"średnia {stats.get('average', '—')}</p>"
                    for unit, stats in summary["by_unit"].items()
                )
            else:
                details = (
                    f"<p>{numeric.get('count', 0)} odpowiedzi · "
                    f"min. {numeric.get('minimum', '—')} · maks. {numeric.get('maximum', '—')} · "
                    f"średnia {numeric.get('average', '—')} {html.escape(summary.get('unit') or '')}</p>"
                )
        elif summary["kind"] == "text":
            details = f"<p>{summary.get('text', {}).get('count', 0)} odpowiedzi</p>"
        sections.append(
            f"<section><div class='eyebrow'>{html.escape(kind_labels.get(summary['kind'], summary['kind']))}</div>"
            f"<h2>{html.escape(summary['prompt'])}</h2>"
            f"<p>{summary['response_count']} odpowiedzi · {summary['missing_count']} braków</p>"
            f"{details}{_distribution(summary)}</section>"
        )
    observations = "".join(f"<li>{html.escape(str(item))}</li>" for item in narrative.get("observations", []))
    return f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
@page {{ size: A4; margin: 22mm 18mm; }}
body {{ background: #F7F4ED; color: #252722; font-family: DejaVu Sans, sans-serif; line-height: 1.45; }}
h1, h2 {{ color: #18382D; font-family: DejaVu Serif, serif; }}
h1 {{ font-size: 30px; margin-bottom: 4px; }} h2 {{ font-size: 18px; margin-bottom: 6px; }}
.eyebrow {{ color: #6f5f3d; letter-spacing: 2px; text-transform: uppercase; font-size: 9px; }}
.rule {{ border-top: 1px solid #B49A68; margin: 18px 0; }}
.metrics {{ display: flex; gap: 8px; margin: 18px 0; }} .metric {{ flex: 1; background: #DED8CA; padding: 10px; }}
.metric span {{ display: block; font-size: 9px; text-transform: uppercase; letter-spacing: 1px; }} .metric strong {{ font-size: 20px; color: #18382D; }}
section {{ break-inside: avoid; border-top: 1px solid #DED8CA; padding: 14px 0; }}
table {{ border-collapse: collapse; width: 100%; margin-top: 8px; }} th, td {{ text-align: left; padding: 5px; border-bottom: 1px solid #DED8CA; }}
th {{ color: #18382D; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; }}
.caption {{ color: #6f5f3d; font-size: 10px; }}
.chart {{ margin: 10px 0; }} .bar-row {{ display: flex; align-items: center; gap: 6px; margin: 3px 0; font-size: 9px; }}
.bar-row > span {{ width: 90px; overflow-wrap: anywhere; }} .bar {{ height: 8px; background: #18382D; min-width: 1px; }} .bar-row strong {{ color: #18382D; }}
</style></head><body>
<div class="eyebrow">Statystyki prywatnego wydarzenia</div>
<h1>{html.escape(str(narrative.get('title', 'Raport wydarzenia')))}</h1>
<p class="caption">{html.escape(str(headline.get('event_context', 'Bieżące wydarzenie')))}</p>
<p class="caption">Utworzono {html.escape(str(snapshot.get('extracted_at', '')))}</p>
<div class="rule"></div><div class="metrics">{cards}</div>
<p>{html.escape(str(narrative.get('introduction', '')))}</p>
<ul>{observations}</ul>
{''.join(sections)}
</body></html>"""


def render_pdf(snapshot: dict[str, Any], narrative: dict[str, Any]) -> bytes:
    try:
        from weasyprint import HTML  # type: ignore[import-untyped]
    except (ImportError, OSError) as exc:
        raise RuntimeError("PDF renderer is unavailable") from exc
    return HTML(string=render_html(snapshot, narrative)).write_pdf()
