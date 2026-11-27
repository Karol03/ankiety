import { useEffect, useState } from "react";
import { api } from "../../services/apiClient";
import type { AdminPage, AdminQuestion } from "../../types/api";
import { numberFormatPayload } from "../../components/survey/responseFormats";
import { parseListChooseFile } from "../../components/admin/listImport";
import { pl } from "../../i18n/pl";
import DeleteQuestionDialog from "../../components/admin/DeleteQuestionDialog";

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
  const [selectedFileName, setSelectedFileName] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
    setSelectedFileName("");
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
    setSelectedFileName("");
  }
  async function deleteQuestion() {
    if (!editingId) return;
    setDeleting(true); setError(""); setMessage("");
    try {
      await api<void>(`/admin/questions/${editingId}`, { method: "DELETE" });
      setQuestions((current) => current.filter((question) => question.id !== editingId));
      resetForm();
      setMessage("Pytanie zostało usunięte.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }
  async function importListFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const importedOptions = await parseListChooseFile(file);
      setOptions(importedOptions.join("\n"));
      setSelectedFileName(file.name);
      setOptionsError("");
    } catch (e) {
      setOptionsError((e as Error).message);
    } finally {
      event.target.value = "";
    }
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
          throw new Error("Opcje listy nie mogą być puste ani się powtarzać.");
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
      setMessage(editingId ? "Pytanie zostało zaktualizowane." : "Pytanie zostało dodane.");
      resetForm();
    } catch (e) {
      const message = (e as Error).message;
      if (format === "list-choose") setOptionsError(message);
      else setError(message);
    }
  }
  const editingQuestion = questions.find((question) => question.id === editingId);
  return <main className="card">
    <h1>Pytania</h1>
    <label>
      <span className="field-label">Edytuj istniejące pytanie</span>
      <select aria-label="Istniejące pytanie" value={editingId} onChange={(e) => {
        const selected = questions.find((question) => question.id === e.target.value);
        if (selected) loadQuestion(selected);
        else resetForm();
      }}>
        <option value="">Utwórz nowe pytanie</option>
        {questions.map((question) => <option key={question.id} value={question.id}>{question.prompt}</option>)}
      </select>
    </label>
    <form onSubmit={submit}>
      <select aria-label="Strona ankiety" value={pageId} onChange={(e) => setPageId(e.target.value)} required>
        <option value="">Wybierz stronę</option>{pages.map((page) => <option key={page.id} value={page.id}>{page.position}. {page.title}</option>)}
      </select>
      <input aria-label="Treść pytania" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Treść pytania" required />
      <input aria-label="Pozycja pytania" type="number" min="1" value={position} onChange={(e) => setPosition(Number(e.target.value))} required />
      <select aria-label="Format odpowiedzi" value={format} onChange={(e) => {
        const nextFormat = e.target.value as typeof format;
        setFormat(nextFormat);
        if (nextFormat !== "list-choose") {
          setSelectedFileName("");
          setOptionsError("");
        }
      }}>
        <option value="text">Tekst</option><option value="number">Liczba</option><option value="scale">Skala</option><option value="choice">Wybór</option><option value="list-choose">Lista wyboru</option>
      </select>
      {format === "text" &&       <input aria-label="Limit znaków" type="number" min="1" max="10000" value={maxLength} onChange={(e) => setMaxLength(Number(e.target.value))} />}
      {format === "number" && <div className="form-grid">
        <input aria-label="Wartość minimalna" type="number" step="any" value={numberMin} onChange={(e) => setNumberMin(e.target.value)} placeholder="Wartość minimalna (opcjonalnie)" />
        <input aria-label="Wartość maksymalna" type="number" step="any" value={numberMax} onChange={(e) => setNumberMax(e.target.value)} placeholder="Wartość maksymalna (opcjonalnie)" />
        <input aria-label="Jednostki" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Jednostki: kg, EUR, minuty" />
      </div>}
      {format === "scale" && <div className="form-grid">
        <input aria-label="Minimum skali" type="number" value={scaleMin} onChange={(e) => setScaleMin(Number(e.target.value))} />
        <input aria-label="Maksimum skali" type="number" value={scaleMax} onChange={(e) => setScaleMax(Number(e.target.value))} />
        <input aria-label="Etykieta minimum skali" value={scaleMinLabel} onChange={(e) => setScaleMinLabel(e.target.value)} placeholder="Etykieta minimum" />
        <input aria-label="Etykieta maksimum skali" value={scaleMaxLabel} onChange={(e) => setScaleMaxLabel(e.target.value)} placeholder="Etykieta maksimum" />
      </div>}
      {format === "choice" && <input aria-label="Opcje wyboru" value={options} onChange={(e) => setOptions(e.target.value)} placeholder="Opcja 1, Opcja 2" required />}
      {format === "list-choose" && <>
        <label>
          <span className="field-label">{pl.admin.importListFile}</span>
          <input
            aria-label={pl.admin.importListFile}
            type="file"
            accept=".txt,text/plain"
            onChange={importListFile}
          />
          <small>{pl.admin.importListHelp}</small>
          {selectedFileName && <span role="status">{pl.admin.selectedFile}: {selectedFileName}</span>}
        </label>
        <textarea aria-label="Opcje listy" value={options} onChange={(e) => setOptions(e.target.value)} placeholder={"Jedna opcja w wierszu"} required />
        {optionsError && <p className="message error" role="alert">{optionsError}</p>}
      </>}
      <label><input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} /> Wymagane</label>
      <div className="button-row">
        <button type="submit">{editingId ? "Zapisz zmiany" : "Dodaj pytanie"}</button>
        {editingId && <button type="button" className="button button-danger" onClick={() => setConfirmingDelete(true)}>Usuń pytanie</button>}
      </div>
    </form>
    {confirmingDelete && editingQuestion && <DeleteQuestionDialog
      question={editingQuestion}
      busy={deleting}
      onCancel={() => setConfirmingDelete(false)}
      onConfirm={deleteQuestion}
    />}
    {message && <p className="status">{message}</p>}{error && <p className="error">{error}</p>}
  </main>;
}
