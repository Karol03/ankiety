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
    <label className="question">
      <span>{question.prompt}{question.required ? " *" : ""}</span>
      {question.response_format.kind === "choice" ? (
        <select value={typeof value === "string" ? value : ""} required={question.required} onChange={(event) => onChange(event.target.value)}>
          <option value="">Choose an answer</option>
          {question.response_format.options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : (
        <input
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
