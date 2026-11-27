import { useEffect, useState } from "react";
import { api } from "../../services/apiClient";
import type { AdminPage } from "../../types/api";

export default function AdminQuestionsPage() {
  const [pages, setPages] = useState<AdminPage[]>([]);
  const [pageId, setPageId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [position, setPosition] = useState(1);
  const [format, setFormat] = useState<"text" | "number" | "choice" | "scale">("text");
  const [options, setOptions] = useState("");
  const [maxLength, setMaxLength] = useState(2000);
  const [unit, setUnit] = useState("");
  const [scaleMin, setScaleMin] = useState(1);
  const [scaleMax, setScaleMax] = useState(5);
  const [scaleMinLabel, setScaleMinLabel] = useState("");
  const [scaleMaxLabel, setScaleMaxLabel] = useState("");
  const [required, setRequired] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => { api<AdminPage[]>("/admin/pages").then(setPages).catch((e) => setError(e.message)); }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setMessage("");
    try {
      await api("/admin/questions", { method: "POST", body: JSON.stringify({
        page_id: pageId,
        position,
        prompt,
        response_format: format === "choice"
          ? { kind: format, options: options.split(",").map((option) => option.trim()).filter(Boolean) }
          : format === "text"
            ? { kind: format, max_length: maxLength }
            : format === "number"
              ? { kind: format, unit: unit || null }
              : { kind: format, min: scaleMin, max: scaleMax, min_label: scaleMinLabel || null, max_label: scaleMaxLabel || null },
        required,
      })});
      setMessage("Question added."); setPrompt("");
    } catch (e) { setError((e as Error).message); }
  }
  return <main className="card">
    <h1>Question administration</h1>
    <form onSubmit={submit}>
      <select aria-label="Survey page" value={pageId} onChange={(e) => setPageId(e.target.value)} required>
        <option value="">Choose a page</option>{pages.map((page) => <option key={page.id} value={page.id}>{page.position}. {page.title}</option>)}
      </select>
      <input aria-label="Question prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Question prompt" required />
      <input aria-label="Question position" type="number" min="1" value={position} onChange={(e) => setPosition(Number(e.target.value))} required />
      <select aria-label="Response format" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
        <option value="text">Text</option><option value="number">Number</option><option value="scale">Scale</option><option value="choice">Choice</option>
      </select>
      {format === "text" && <input aria-label="Character limit" type="number" min="1" max="10000" value={maxLength} onChange={(e) => setMaxLength(Number(e.target.value))} />}
      {format === "number" && <input aria-label="Measurement unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, EUR, minutes" />}
      {format === "scale" && <div className="form-grid">
        <input aria-label="Scale minimum" type="number" value={scaleMin} onChange={(e) => setScaleMin(Number(e.target.value))} />
        <input aria-label="Scale maximum" type="number" value={scaleMax} onChange={(e) => setScaleMax(Number(e.target.value))} />
        <input aria-label="Scale minimum label" value={scaleMinLabel} onChange={(e) => setScaleMinLabel(e.target.value)} placeholder="Minimum label" />
        <input aria-label="Scale maximum label" value={scaleMaxLabel} onChange={(e) => setScaleMaxLabel(e.target.value)} placeholder="Maximum label" />
      </div>}
      {format === "choice" && <input aria-label="Choice options" value={options} onChange={(e) => setOptions(e.target.value)} placeholder="Option 1, Option 2" required />}
      <label><input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} /> Required</label>
      <button type="submit">Add question</button>
    </form>
    {message && <p className="status">{message}</p>}{error && <p className="error">{error}</p>}
  </main>;
}
