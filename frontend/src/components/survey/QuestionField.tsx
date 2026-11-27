import { useState } from "react";
import type { Question } from "../../types/api";
import { inputType } from "./responseFormats";

export default function QuestionField({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: unknown;
  onChange: (value: string | number | undefined) => void;
}) {
  const [search, setSearch] = useState("");
  const options = question.response_format.kind === "list-choose" ? question.response_format.options : [];
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleOptions = options.filter((option) => option.toLocaleLowerCase().includes(normalizedSearch));
  return (
    <label className="question field">
      <span className="field-label">
        {question.prompt}
        {question.required && <span className="required-mark" aria-label="required"> *</span>}
      </span>
      {question.response_format.kind === "list-choose" ? (
        <div className="list-choose-field">
          <input
            className="control"
            aria-label={`${question.prompt} search`}
            placeholder="Search options"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="list-choose-options" role="radiogroup" aria-label={`${question.prompt} options`}>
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
            {visibleOptions.length === 0 && <span className="caption">No matching options.</span>}
          </div>
        </div>
      ) : question.response_format.kind === "choice" ? (
        <select className="control" value={typeof value === "string" ? value : ""} required={question.required} onChange={(event) => onChange(event.target.value)}>
          <option value="">Choose an answer</option>
          {question.response_format.options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : (
        <input
          className="control"
          type={inputType(question.response_format)}
          value={value === undefined ? "" : String(value)}
          required={question.required}
          onChange={(event) => onChange(
            event.target.value === ""
              ? undefined
              : question.response_format.kind === "number"
                ? Number(event.target.value)
                : event.target.value,
          )}
        />
      )}
    </label>
  );
}
