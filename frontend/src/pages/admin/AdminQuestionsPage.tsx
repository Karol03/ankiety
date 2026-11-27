import { useEffect, useState } from "react";
import { api } from "../../services/apiClient";
import type { AdminPage, AdminQuestion } from "../../types/api";
import { numberFormatPayload } from "../../components/survey/responseFormats";

export default function AdminQuestionsPage() {
  const [pages, setPages] = useState<AdminPage[]>([]);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [editingId, setEditingId] = useState("");
  const [pageId, setPageId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [position, setPosition] = useState(1);
  const [format, setFormat] = useState<"text" | "number" | "choice" | "list-choose" | "scale">("text");
  const [options, setOptions] = useState("");
  const [maxLength, setMaxLength] = useState(2000);
  const [unit, setUnit] = useState("");
  const [numberMin, setNumberMin] = useState("");
  const [numberMax, setNumberMax] = useState("");
  const [scaleMin, setScaleMin] = useState(1);
  const [scaleMax, setScaleMax] = useState(5);
  const [scaleMinLabel, setScaleMinLabel] = useState("");
  const [scaleMaxLabel, setScaleMaxLabel] = useState("");
  const [required, setRequired] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [optionsError, setOptionsError] = useState("");
  useEffect(() => {
    Promise.all([api<AdminPage[]>("/admin/pages"), api<AdminQuestion[]>("/admin/questions")])
      .then(([loadedPages, loadedQuestions]) => { setPages(loadedPages); setQuestions(loadedQuestions); })
      .catch((e) => setError(e.message));
  }, []);
  function loadQuestion(question: AdminQuestion) {
    setEditingId(question.id);
    setPageId(question.page_id);
    setPrompt(question.prompt);
    setPosition(question.position);
    setFormat(question.response_format.kind);
    setRequired(question.required);
    if (question.response_format.kind === "list-choose") setOptions(question.response_format.options.join("\n"));
    else if (question.response_format.kind === "choice") setOptions(question.response_format.options.join(", "));
    else if (question.response_format.kind === "text") setMaxLength(question.response_format.max_length);
    else if (question.response_format.kind === "number") {
      const numberFormat = question.response_format;
      setUnit((numberFormat.units?.length ? numberFormat.units : numberFormat.unit ? [numberFormat.unit] : []).join(", "));
      setNumberMin(numberFormat.min == null ? "" : String(numberFormat.min));
      setNumberMax(numberFormat.max == null ? "" : String(numberFormat.max));
    }
    else {
      setScaleMin(question.response_format.min);
      setScaleMax(question.response_format.max);
      setScaleMinLabel(question.response_format.min_label ?? "");
      setScaleMaxLabel(question.response_format.max_label ?? "");
      setOptions("");
    }
  }
  function resetForm() {
    setEditingId("");
    setPrompt("");
    setOptions("");
    setOptionsError("");
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setMessage(""); setOptionsError("");
    try {
      const optionLabels = format === "list-choose"
        ? options.split(/\r?\n/).map((option) => option.trim())
        : options.split(",").map((option) => option.trim()).filter(Boolean);
      if (format === "list-choose") {
        const duplicate = optionLabels.find((option, index) =>
          !option || optionLabels.slice(0, index).some((previous) => previous.toLocaleLowerCase() === option.toLocaleLowerCase()));
        if (duplicate !== undefined) {
          throw new Error("List options must be non-blank and unique.");
        }
      }
      const payload = {
        page_id: pageId,
        position,
        prompt,
        response_format: format === "choice" || format === "list-choose"
          ? { kind: format, options: optionLabels }
          : format === "text"
            ? { kind: format, max_length: maxLength }
            : format === "number"
              ? numberFormatPayload(unit, numberMin, numberMax)
              : { kind: format, min: scaleMin, max: scaleMax, min_label: scaleMinLabel || null, max_label: scaleMaxLabel || null },
        required,
      };
      const saved = await api<AdminQuestion>(editingId ? `/admin/questions/${editingId}` : "/admin/questions", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      setQuestions((current) => editingId
        ? current.map((question) => question.id === saved.id ? saved : question)
        : [...current, saved]);
      setMessage(editingId ? "Question updated." : "Question added.");
      resetForm();
    } catch (e) {
      const message = (e as Error).message;
      if (format === "list-choose" && message.includes("List options")) setOptionsError(message);
      else setError(message);
    }
  }
  return <main className="card">
    <h1>Question administration</h1>
    <label>
      <span className="field-label">Edit an existing question</span>
      <select aria-label="Existing question" value={editingId} onChange={(e) => {
        const selected = questions.find((question) => question.id === e.target.value);
        if (selected) loadQuestion(selected);
        else resetForm();
      }}>
        <option value="">Create a new question</option>
        {questions.map((question) => <option key={question.id} value={question.id}>{question.prompt}</option>)}
      </select>
    </label>
    <form onSubmit={submit}>
      <select aria-label="Survey page" value={pageId} onChange={(e) => setPageId(e.target.value)} required>
        <option value="">Choose a page</option>{pages.map((page) => <option key={page.id} value={page.id}>{page.position}. {page.title}</option>)}
      </select>
      <input aria-label="Question prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Question prompt" required />
      <input aria-label="Question position" type="number" min="1" value={position} onChange={(e) => setPosition(Number(e.target.value))} required />
      <select aria-label="Response format" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
        <option value="text">Text</option><option value="number">Number</option><option value="scale">Scale</option><option value="choice">Choice</option><option value="list-choose">List choose</option>
      </select>
      {format === "text" && <input aria-label="Character limit" type="number" min="1" max="10000" value={maxLength} onChange={(e) => setMaxLength(Number(e.target.value))} />}
      {format === "number" && <div className="form-grid">
        <input aria-label="Minimum" type="number" step="any" value={numberMin} onChange={(e) => setNumberMin(e.target.value)} placeholder="Minimum (optional)" />
        <input aria-label="Maximum" type="number" step="any" value={numberMax} onChange={(e) => setNumberMax(e.target.value)} placeholder="Maximum (optional)" />
        <input aria-label="Units" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Units: kg, EUR, minutes" />
      </div>}
      {format === "scale" && <div className="form-grid">
        <input aria-label="Scale minimum" type="number" value={scaleMin} onChange={(e) => setScaleMin(Number(e.target.value))} />
        <input aria-label="Scale maximum" type="number" value={scaleMax} onChange={(e) => setScaleMax(Number(e.target.value))} />
        <input aria-label="Scale minimum label" value={scaleMinLabel} onChange={(e) => setScaleMinLabel(e.target.value)} placeholder="Minimum label" />
        <input aria-label="Scale maximum label" value={scaleMaxLabel} onChange={(e) => setScaleMaxLabel(e.target.value)} placeholder="Maximum label" />
      </div>}
      {format === "choice" && <input aria-label="Choice options" value={options} onChange={(e) => setOptions(e.target.value)} placeholder="Option 1, Option 2" required />}
      {format === "list-choose" && <>
        <textarea aria-label="List options" value={options} onChange={(e) => setOptions(e.target.value)} placeholder={"One option per line"} required />
        {optionsError && <p className="message error" role="alert">{optionsError}</p>}
      </>}
      <label><input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} /> Required</label>
      <button type="submit">{editingId ? "Save changes" : "Add question"}</button>
    </form>
    {message && <p className="status">{message}</p>}{error && <p className="error">{error}</p>}
  </main>;
}
