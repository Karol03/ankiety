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
  return (
    <label className="question field">
      <span className="field-label">
        {question.prompt}
        {question.required && <span className="required-mark" aria-label="required"> *</span>}
      </span>
      {question.response_format.kind === "choice" ? (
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
