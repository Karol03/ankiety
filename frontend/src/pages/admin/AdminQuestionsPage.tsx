import { Fragment, useEffect, useState } from "react";
import { api, apiBlob } from "../../services/apiClient";
import type { AdminQuestion, AdminResponseFormat } from "../../types/api";
import { numberFormatPayload } from "../../components/survey/responseFormats";
import { parseListChooseFile } from "../../components/admin/listImport";
import { pl } from "../../i18n/pl";
import DeleteQuestionDialog from "../../components/admin/DeleteQuestionDialog";
import ScriptEnvironmentNote from "../../components/admin/ScriptEnvironmentNote";

type Format = AdminResponseFormat["kind"];

const NEW_QUESTION = "new";
const PROMPT_PREVIEW_LENGTH = 200;
const MAX_SCRIPT_LENGTH = 5000;

const FORMAT_LABELS: Record<Format, string> = {
  text: "Tekst",
  number: "Liczba",
  scale: "Skala",
  choice: "Wybór",
  "list-choose": "Lista wyboru",
};

function promptPreview(prompt: string) {
  return prompt.length > PROMPT_PREVIEW_LENGTH ? `${prompt.slice(0, PROMPT_PREVIEW_LENGTH).trimEnd()}…` : prompt;
}

function answerCount(format: AdminResponseFormat): number | null {
  if (format.kind === "choice" || format.kind === "list-choose") return format.options.length;
  if (format.kind === "scale") return Math.max(0, format.max - format.min + 1);
  return null;
}

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [format, setFormat] = useState<Format>("text");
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
  const [script, setScript] = useState("");
  const [searchable, setSearchable] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  useEffect(() => {
    api<AdminQuestion[]>("/admin/questions")
      .then(setQuestions)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  /** Move the question at `from` so it ends up at index `to`, and save. */
  async function moveQuestion(from: number, to: number) {
    if (reordering || from === to || to < 0 || to >= questions.length) return;
    const previous = questions;
    const next = [...questions];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setQuestions(next);
    setReordering(true); setError(""); setMessage("");
    try {
      const saved = await api<AdminQuestion[]>("/admin/questions/order", {
        method: "PUT",
        body: JSON.stringify({ question_ids: next.map((question) => question.id) }),
      });
      setQuestions(saved);
      setMessage("Kolejność pytań została zapisana.");
    } catch (e) {
      setQuestions(previous);
      setError((e as Error).message);
    } finally {
      setReordering(false);
    }
  }

  function dropTargetIndex(event: React.DragEvent<HTMLTableRowElement>, index: number) {
    const box = event.currentTarget.getBoundingClientRect();
    return event.clientY > box.top + box.height / 2 ? index + 1 : index;
  }

  function finishDrag() {
    if (dragIndex !== null && dropIndex !== null) {
      // dropIndex is an insertion point between rows; convert it to the
      // moved question's final index.
      moveQuestion(dragIndex, dropIndex > dragIndex ? dropIndex - 1 : dropIndex);
    }
    setDragIndex(null);
    setDropIndex(null);
  }

  function clearFeedback() {
    setError(""); setFormError(""); setMessage(""); setOptionsError("");
  }

  function openNewQuestion() {
    clearFeedback();
    setEditingId(NEW_QUESTION);
    setPrompt("");
    setFormat("text");
    setOptions("");
    setMaxLength(2000);
    setUnit(""); setNumberMin(""); setNumberMax("");
    setScaleMin(1); setScaleMax(5); setScaleMinLabel(""); setScaleMaxLabel("");
    setRequired(true);
    setScript("");
    setSearchable(true);
    setSelectedFileName("");
  }

  function loadQuestion(question: AdminQuestion) {
    clearFeedback();
    setEditingId(question.id);
    setPrompt(question.prompt);
    setFormat(question.response_format.kind);
    setRequired(question.required);
    setScript(question.script ?? "");
    setSelectedFileName("");
    setOptions("");
    const responseFormat = question.response_format;
    if (responseFormat.kind === "list-choose") {
      setOptions(responseFormat.options.join("\n"));
      setSearchable(responseFormat.searchable !== false);
    }
    else if (responseFormat.kind === "choice") setOptions(responseFormat.options.join("\n"));
    else if (responseFormat.kind === "text") setMaxLength(responseFormat.max_length);
    else if (responseFormat.kind === "number") {
      setUnit((responseFormat.units?.length ? responseFormat.units : responseFormat.unit ? [responseFormat.unit] : []).join(", "));
      setNumberMin(responseFormat.min == null ? "" : String(responseFormat.min));
      setNumberMax(responseFormat.max == null ? "" : String(responseFormat.max));
    } else {
      setScaleMin(responseFormat.min);
      setScaleMax(responseFormat.max);
      setScaleMinLabel(responseFormat.min_label ?? "");
      setScaleMaxLabel(responseFormat.max_label ?? "");
    }
  }

  function toggleQuestion(question: AdminQuestion) {
    if (editingId === question.id) closeEditor();
    else loadQuestion(question);
  }

  function closeEditor() {
    setEditingId("");
    setFormError("");
    setOptionsError("");
    setSelectedFileName("");
  }

  async function deleteQuestion() {
    if (!editingId || editingId === NEW_QUESTION) return;
    setDeleting(true); clearFeedback();
    try {
      await api<void>(`/admin/questions/${editingId}`, { method: "DELETE" });
      setQuestions((current) => current.filter((question) => question.id !== editingId));
      closeEditor();
      setMessage("Pytanie zostało usunięte.");
    } catch (e) {
      setFormError((e as Error).message);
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
    clearFeedback();
    const isNew = editingId === NEW_QUESTION;
    setSaving(true);
    try {
      const optionLabels = format === "list-choose"
        ? options.split(/\r?\n/).map((option) => option.trim())
        : options.split(/\r?\n/).map((option) => option.trim()).filter(Boolean);
      if (format === "list-choose") {
        const duplicate = optionLabels.find((option, index) =>
          !option || optionLabels.slice(0, index).some((previous) => previous.toLocaleLowerCase() === option.toLocaleLowerCase()));
        if (duplicate !== undefined) {
          throw new Error("Opcje listy nie mogą być puste ani się powtarzać.");
        }
      }
      const payload = {
        prompt,
        response_format: format === "list-choose"
          ? { kind: format, options: optionLabels, searchable }
          : format === "choice"
          ? { kind: format, options: optionLabels }
          : format === "text"
            ? { kind: format, max_length: maxLength }
            : format === "number"
              ? numberFormatPayload(unit, numberMin, numberMax)
              : { kind: format, min: scaleMin, max: scaleMax, min_label: scaleMinLabel || null, max_label: scaleMaxLabel || null },
        required,
        script: script.trim() ? script : null,
      };
      const saved = await api<AdminQuestion>(isNew ? "/admin/questions" : `/admin/questions/${editingId}`, {
        method: isNew ? "POST" : "PUT",
        body: JSON.stringify(payload),
      });
      setQuestions((current) => isNew
        ? [...current, saved]
        : current.map((question) => question.id === saved.id ? saved : question));
      setMessage(isNew ? "Pytanie zostało dodane." : "Pytanie zostało zaktualizowane.");
      closeEditor();
    } catch (e) {
      const errorMessage = (e as Error).message;
      if (format === "list-choose") setOptionsError(errorMessage);
      else setFormError(errorMessage);
    } finally {
      setSaving(false);
    }
  }

  const editingQuestion = questions.find((question) => question.id === editingId);
  const isNew = editingId === NEW_QUESTION;

  const editor = <form className="question-editor" onSubmit={submit}>
    <label className="field">
      <span className="field-label">Treść pytania</span>
      <textarea className="control" aria-label="Treść pytania" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Wpisz treść pytania" rows={3} required />
    </label>
    <div className="form-grid">
      <label className="field">
        <span className="field-label">Typ pytania</span>
        <select aria-label="Typ pytania" value={format} onChange={(e) => {
          const nextFormat = e.target.value as Format;
          setFormat(nextFormat);
          if (nextFormat !== "list-choose") {
            setSelectedFileName("");
            setOptionsError("");
          }
        }}>
          {(Object.keys(FORMAT_LABELS) as Format[]).map((kind) => <option key={kind} value={kind}>{FORMAT_LABELS[kind]}</option>)}
        </select>
      </label>
      <label className="checkbox-field">
        <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
        <span>Wymagane</span>
      </label>
    </div>

    {format === "text" && <label className="field">
      <span className="field-label">Limit znaków</span>
      <input aria-label="Limit znaków" type="number" min="1" max="10000" value={maxLength} onChange={(e) => setMaxLength(Number(e.target.value))} />
    </label>}

    {format === "number" && <div className="form-grid">
      <label className="field">
        <span className="field-label">Wartość minimalna</span>
        <input aria-label="Wartość minimalna" type="number" step="any" value={numberMin} onChange={(e) => setNumberMin(e.target.value)} placeholder="Opcjonalnie" />
      </label>
      <label className="field">
        <span className="field-label">Wartość maksymalna</span>
        <input aria-label="Wartość maksymalna" type="number" step="any" value={numberMax} onChange={(e) => setNumberMax(e.target.value)} placeholder="Opcjonalnie" />
      </label>
      <label className="field form-grid-wide">
        <span className="field-label">Jednostki</span>
        <input aria-label="Jednostki" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="np. kg, EUR, minuty" />
      </label>
    </div>}

    {format === "scale" && <div className="form-grid">
      <label className="field">
        <span className="field-label">Minimum skali</span>
        <input aria-label="Minimum skali" type="number" value={scaleMin} onChange={(e) => setScaleMin(Number(e.target.value))} />
      </label>
      <label className="field">
        <span className="field-label">Maksimum skali</span>
        <input aria-label="Maksimum skali" type="number" value={scaleMax} onChange={(e) => setScaleMax(Number(e.target.value))} />
      </label>
      <label className="field">
        <span className="field-label">Etykieta minimum</span>
        <input aria-label="Etykieta minimum skali" value={scaleMinLabel} onChange={(e) => setScaleMinLabel(e.target.value)} placeholder="Opcjonalnie" />
      </label>
      <label className="field">
        <span className="field-label">Etykieta maksimum</span>
        <input aria-label="Etykieta maksimum skali" value={scaleMaxLabel} onChange={(e) => setScaleMaxLabel(e.target.value)} placeholder="Opcjonalnie" />
      </label>
    </div>}

    {format === "choice" && <label className="field">
      <span className="field-label">Odpowiedzi</span>
      <textarea className="control" aria-label="Opcje wyboru" value={options} onChange={(e) => setOptions(e.target.value)} placeholder={"Opcja 1\nOpcja 2"} rows={5} required />
      <small className="field-help">Każda odpowiedź w osobnym wierszu.</small>
    </label>}

    {format === "list-choose" && <>
      <label className="field">
        <span className="field-label">Odpowiedzi</span>
        <textarea className="control" aria-label="Opcje listy" value={options} onChange={(e) => setOptions(e.target.value)} placeholder="Jedna opcja w wierszu" rows={6} required />
      </label>
      <label className="field">
        <span className="field-label">{pl.admin.importListFile}</span>
        <input aria-label={pl.admin.importListFile} type="file" accept=".txt,text/plain" onChange={importListFile} />
        <small className="field-help">{pl.admin.importListHelp}</small>
        {selectedFileName && <span role="status">{pl.admin.selectedFile}: {selectedFileName}</span>}
      </label>
      <label className="checkbox-field">
        <input type="checkbox" checked={searchable} onChange={(e) => setSearchable(e.target.checked)} />
        <span>Pokaż pole wyszukiwania</span>
      </label>
      {optionsError && <p className="message error" role="alert">{optionsError}</p>}
    </>}

    <label className="field">
      <span className="field-label">Skrypt Python (opcjonalnie)</span>
      <textarea
        className="control script-editor"
        aria-label="Skrypt Python"
        value={script}
        onChange={(e) => setScript(e.target.value)}
        placeholder={"# Uruchamiany po każdej odpowiedzi na to pytanie.\n# Zmienna answer zawiera odpowiedź uczestnika.\nprint(answer)"}
        rows={6}
        maxLength={MAX_SCRIPT_LENGTH}
        spellCheck={false}
      />
      <small className="field-help">
        Skrypt uruchamia się po każdej odpowiedzi na to pytanie. Odpowiedź uczestnika jest dostępna w zmiennej <code>answer</code>.
        Wynik (print) i błędy są widoczne w profilu uczestnika. {script.length} / {MAX_SCRIPT_LENGTH}
      </small>
      <ScriptEnvironmentNote />
    </label>

    {formError && <p className="error question-editor-error" role="alert">{formError}</p>}

    <div className="question-editor-actions">
      <div className="question-editor-actions-main">
        <button type="submit" className="button button-primary" disabled={saving}>{isNew ? "Dodaj pytanie" : "Zapisz zmiany"}</button>
        <button type="button" className="button button-secondary" onClick={closeEditor}>Anuluj</button>
      </div>
      {!isNew && <button type="button" className="button button-danger" onClick={() => setConfirmingDelete(true)}>Usuń pytanie</button>}
    </div>
  </form>;

  async function exportQuestions() {
    setExporting(true); setError("");
    try {
      // A ZIP with one Markdown file per question (at most 20 answers each).
      const blob = await apiBlob("/admin/questions/export");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pytania-${new Date().toISOString().slice(0, 10)}.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  return <main className="card questions-admin">
    <div className="section-heading">
      <div>
        <h1>Pytania</h1>
        <p className="questions-admin-count">{loading ? "Wczytywanie…" : `Liczba pytań: ${questions.length}`}</p>
      </div>
      <div className="questions-admin-actions">
        <button type="button" className="button button-secondary" onClick={exportQuestions} disabled={exporting || loading || questions.length === 0}>
          {exporting ? "Eksportowanie…" : "Eksportuj (Markdown)"}
        </button>
        <button type="button" className="button button-primary" onClick={openNewQuestion} disabled={isNew}>Nowe pytanie</button>
      </div>
    </div>

    {message && <p className="status" role="status">{message}</p>}
    {error && <p className="error" role="alert">{error}</p>}

    <div className="questions-table-wrap">
      <table className="questions-table">
        <thead>
          <tr>
            <th scope="col" className="col-handle"><span className="visually-hidden">Przeciągnij, aby zmienić kolejność</span></th>
            <th scope="col" className="col-number">Lp.</th>
            <th scope="col">Pytanie</th>
            <th scope="col" className="col-type">Typ</th>
            <th scope="col" className="col-count">Odpowiedzi</th>
            <th scope="col" className="col-required">Wymagane</th>
            <th scope="col" className="col-order">Kolejność</th>
          </tr>
        </thead>
        <tbody>
          {questions.map((question, index) => {
            const expanded = editingId === question.id;
            const count = answerCount(question.response_format);
            return <Fragment key={question.id}>
              <tr
                className={[
                  "question-row",
                  expanded ? "is-expanded" : "",
                  dragIndex === index ? "is-dragging" : "",
                  dropIndex === index && dragIndex !== null ? "is-drop-before" : "",
                  dropIndex === index + 1 && dragIndex !== null && index === questions.length - 1 ? "is-drop-after" : "",
                ].filter(Boolean).join(" ")}
                onClick={() => toggleQuestion(question)}
                draggable={!reordering}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", question.id); setDragIndex(index); }}
                onDragOver={(e) => { if (dragIndex === null) return; e.preventDefault(); setDropIndex(dropTargetIndex(e, index)); }}
                onDrop={(e) => { e.preventDefault(); finishDrag(); }}
                onDragEnd={() => { setDragIndex(null); setDropIndex(null); }}
              >
                <td className="col-handle" title="Przeciągnij, aby zmienić kolejność" aria-hidden="true">⠿</td>
                <td className="col-number">{index + 1}</td>
                <td>
                  <button
                    type="button"
                    className="question-row-toggle"
                    aria-expanded={expanded}
                    aria-controls={`question-editor-${question.id}`}
                    onClick={(e) => { e.stopPropagation(); toggleQuestion(question); }}
                  >
                    {promptPreview(question.prompt)}
                  </button>
                  {question.script ? <span className="script-badge">Skrypt</span> : null}
                </td>
                <td className="col-type">{FORMAT_LABELS[question.response_format.kind]}</td>
                <td className="col-count">{count ?? "—"}</td>
                <td className="col-required">{question.required ? "Tak" : "Nie"}</td>
                <td className="col-order" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="order-button" aria-label={`Przenieś wyżej: ${question.prompt}`} title="Przenieś wyżej"
                    disabled={reordering || index === 0} onClick={() => moveQuestion(index, index - 1)}>↑</button>
                  <button type="button" className="order-button" aria-label={`Przenieś niżej: ${question.prompt}`} title="Przenieś niżej"
                    disabled={reordering || index === questions.length - 1} onClick={() => moveQuestion(index, index + 1)}>↓</button>
                </td>
              </tr>
              {expanded && <tr className="question-editor-row" id={`question-editor-${question.id}`}>
                <td colSpan={7}>{editor}</td>
              </tr>}
            </Fragment>;
          })}
          {isNew && <>
            <tr className="question-row is-expanded is-new">
              <td className="col-handle" />
              <td className="col-number">{questions.length + 1}</td>
              <td colSpan={5}><strong>Nowe pytanie</strong></td>
            </tr>
            <tr className="question-editor-row">
              <td colSpan={7}>{editor}</td>
            </tr>
          </>}
          {!loading && !questions.length && !isNew && <tr>
            <td colSpan={7} className="questions-empty">Brak pytań. Kliknij „Nowe pytanie”, aby dodać pierwsze.</td>
          </tr>}
        </tbody>
      </table>
    </div>

    {confirmingDelete && editingQuestion && <DeleteQuestionDialog
      question={editingQuestion}
      busy={deleting}
      onCancel={() => setConfirmingDelete(false)}
      onConfirm={deleteQuestion}
    />}
  </main>;
}
