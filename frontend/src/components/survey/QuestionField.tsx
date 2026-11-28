import { useState } from "react";
import type { Question } from "../../types/api";
import { numberRangeError, numberUnits } from "./responseFormats";
import UnitSelect from "./UnitSelect";
import { pl } from "../../i18n/pl";

type QuestionValue = string | number | { value: number; unit: string } | undefined;

function Prompt({ question }: { question: Question }) {
  return <>
    {question.prompt}
    {question.required && <span className="required-mark" aria-label={pl.common.required}> *</span>}
  </>;
}

export default function QuestionField({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: unknown;
  onChange: (value: QuestionValue) => void;
}) {
  const format = question.response_format;

  // Radio-based answers are a group: a fieldset whose legend is the question.
  if (format.kind === "choice" || format.kind === "scale" || format.kind === "list-choose") {
    return (
      <fieldset className="question field question-group">
        <legend className="field-label"><Prompt question={question} /></legend>
        {format.kind === "list-choose" && <p className="question-hint">{pl.survey.chooseOne}</p>}
        {format.kind === "choice" ? <ChoiceInput question={question} value={value} onChange={onChange} />
          : format.kind === "scale" ? <ScaleInput question={question} value={value} onChange={onChange} />
          : <ListChooseInput question={question} value={value} onChange={onChange} />}
      </fieldset>
    );
  }

  return (
    <label className="question field">
      <span className="field-label"><Prompt question={question} /></span>
      {format.kind === "number" ? (
        <NumberInput question={question} value={value} onChange={onChange} />
      ) : (
        <textarea
          className="control text-answer"
          rows={5}
          maxLength={format.kind === "text" ? format.max_length : undefined}
          value={value === undefined ? "" : String(value)}
          required={question.required}
          onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.value)}
        />
      )}
    </label>
  );
}

function ChoiceInput({ question, value, onChange }: { question: Question; value: unknown; onChange: (value: QuestionValue) => void }) {
  const format = question.response_format;
  if (format.kind !== "choice") return null;
  return (
    <div className="choice-options">
      {format.options.map((option) => (
        <label className={`choice-option${value === option ? " is-selected" : ""}`} key={option}>
          <input type="radio" name={question.id} value={option} checked={value === option} required={question.required} onChange={() => onChange(option)} />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

function ScaleInput({ question, value, onChange }: { question: Question; value: unknown; onChange: (value: QuestionValue) => void }) {
  const format = question.response_format;
  if (format.kind !== "scale") return null;
  const points = Array.from({ length: format.max - format.min + 1 }, (_, index) => format.min + index);
  return (
    <div className="scale-field">
      <div className="scale-points" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
        {points.map((point) => (
          <label className={`scale-point${value === point ? " is-selected" : ""}`} key={point}>
            <input type="radio" name={question.id} value={point} checked={value === point} required={question.required} onChange={() => onChange(point)} />
            <span>{point}</span>
          </label>
        ))}
      </div>
      {(format.min_label || format.max_label) && (
        <div className="scale-labels" aria-hidden="true">
          <span>{format.min_label}</span>
          <span>{format.max_label}</span>
        </div>
      )}
    </div>
  );
}

function ListChooseInput({ question, value, onChange }: { question: Question; value: unknown; onChange: (value: QuestionValue) => void }) {
  const [search, setSearch] = useState("");
  const format = question.response_format;
  if (format.kind !== "list-choose") return null;
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleOptions = format.options.filter((option) => option.toLocaleLowerCase().includes(normalizedSearch));
  return (
    <div className="list-choose-field">
      {format.searchable !== false && <input
        className="control"
        aria-label={`${question.prompt} — wyszukiwanie`}
        placeholder={pl.survey.searchOptions}
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />}
      <div className="list-choose-options" role="radiogroup" aria-label={`${question.prompt} — opcje`}>
        {visibleOptions.map((option) => (
          <label className={`list-choose-option${value === option ? " is-selected" : ""}`} key={option}>
            <input type="radio" name={question.id} value={option} checked={value === option} required={question.required} onChange={() => onChange(option)} />
            <span className="list-choose-check" aria-hidden="true">{value === option ? "✓" : ""}</span>
            <span className="list-choose-text">{option}</span>
          </label>
        ))}
        {visibleOptions.length === 0 && <span className="caption list-choose-empty">{pl.survey.noMatchingOptions}</span>}
      </div>
    </div>
  );
}

function NumberInput({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: unknown;
  onChange: (value: QuestionValue) => void;
}) {
  const format = question.response_format;
  const units = numberUnits(format);
  const multiUnit = units.length >= 2;
  const answer = multiUnit && value && typeof value === "object" ? (value as { value?: number; unit?: string }) : undefined;
  const [unit, setUnit] = useState(answer?.unit ?? units[0] ?? "");
  const number = multiUnit ? answer?.value : (value as number | undefined);
  const error = numberRangeError(format, number, unit || units[0] || "");
  const emit = (amount: number | undefined, selectedUnit: string) =>
    onChange(amount === undefined ? undefined : multiUnit ? { value: amount, unit: selectedUnit } : amount);
  return (
    <>
      <span className="number-field">
        <input
          className="control"
          type="number"
          step="any"
          min={format.kind === "number" ? format.min ?? undefined : undefined}
          max={format.kind === "number" ? format.max ?? undefined : undefined}
          value={number === undefined ? "" : String(number)}
          required={question.required}
          aria-invalid={error ? true : undefined}
          onChange={(event) => emit(event.target.value === "" ? undefined : Number(event.target.value), unit)}
        />
        <UnitSelect
          units={units}
          value={unit}
          label={`${question.prompt} — jednostka`}
          onChange={(selected) => { setUnit(selected); emit(number, selected); }}
        />
      </span>
      {error && <span className="field-error" role="alert">{error}</span>}
    </>
  );
}
