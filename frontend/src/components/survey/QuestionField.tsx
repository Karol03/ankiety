import { useState } from "react";
import type { Question } from "../../types/api";
import { inputType, numberRangeError, numberUnits } from "./responseFormats";
import UnitSelect from "./UnitSelect";
import { pl } from "../../i18n/pl";

type QuestionValue = string | number | { value: number; unit: string } | undefined;

export default function QuestionField({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: unknown;
  onChange: (value: QuestionValue) => void;
}) {
  const [search, setSearch] = useState("");
  const options = question.response_format.kind === "list-choose" ? question.response_format.options : [];
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleOptions = options.filter((option) => option.toLocaleLowerCase().includes(normalizedSearch));
  return (
    <label className="question field">
      <span className="field-label">
        {question.prompt}
        {question.required && <span className="required-mark" aria-label={pl.common.required}> *</span>}
      </span>
      {question.response_format.kind === "list-choose" ? (
        <div className="list-choose-field">
          <input
            className="control"
            aria-label={`${question.prompt} — wyszukiwanie`}
            placeholder={pl.survey.searchOptions}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="list-choose-options" role="radiogroup" aria-label={`${question.prompt} — opcje`}>
            {visibleOptions.map((option) => (
              <label className="list-choose-option" key={option}>
                <input
                  type="radio"
                  name={question.id}
                  value={option}
                  checked={value === option}
                  required={question.required}
                  onChange={() => onChange(option)}
                />
                <span>{option}</span>
              </label>
            ))}
            {visibleOptions.length === 0 && <span className="caption">{pl.survey.noMatchingOptions}</span>}
          </div>
        </div>
      ) : question.response_format.kind === "choice" ? (
        <select className="control" value={typeof value === "string" ? value : ""} required={question.required} onChange={(event) => onChange(event.target.value)}>
          <option value="">{pl.survey.chooseAnswer}</option>
          {question.response_format.options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : question.response_format.kind === "number" ? (
        <NumberInput question={question} value={value} onChange={onChange} />
      ) : question.response_format.kind === "scale" ? (
        <ScaleInput question={question} value={value} onChange={onChange} />
      ) : (
        <input
          className="control"
          type={inputType(question.response_format)}
          maxLength={question.response_format.kind === "text" ? question.response_format.max_length : undefined}
          value={value === undefined ? "" : String(value)}
          required={question.required}
          onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.value)}
        />
      )}
    </label>
  );
}

function ScaleInput({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: unknown;
  onChange: (value: QuestionValue) => void;
}) {
  const format = question.response_format;
  if (format.kind !== "scale") return null;
  return (
    <div className="scale-field">
      <span className="scale-label">{format.min_label ?? format.min}</span>
      <input
        className="control"
        type="range"
        min={format.min}
        max={format.max}
        step="1"
        value={typeof value === "number" ? value : format.min}
        required={question.required}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={question.prompt}
      />
      <span className="scale-label">{format.max_label ?? format.max}</span>
      <output>{typeof value === "number" ? value : format.min}</output>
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
