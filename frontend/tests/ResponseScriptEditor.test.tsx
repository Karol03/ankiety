import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ResponseScriptEditor, { ScriptView, scriptDraftError } from "../src/components/admin/ResponseScriptEditor";
import ParticipantProfile, { hasScript } from "../src/components/admin/ParticipantProfile";

describe("ResponseScriptEditor", () => {
  it("shows the add form when there is no script", () => {
    const html = renderToStaticMarkup(<ResponseScriptEditor responseId="r1" script={null} onChange={() => {}} />);
    expect(html).toContain("<textarea");
    expect(html).toContain("Zapisz");
  });

  it("renders script as literal text in pre/code with indentation", () => {
    const html = renderToStaticMarkup(<ScriptView script={{ content: "  <b>x</b>\n\ty", updated_at: "t" }} />);
    expect(html).toContain("<pre");
    expect(html).toContain("<code>  &lt;b&gt;x&lt;/b&gt;\n\ty</code>");
  });

  it("offers edit and remove for an existing script", () => {
    const html = renderToStaticMarkup(
      <ResponseScriptEditor responseId="r1" script={{ content: "x", updated_at: "t" }} onChange={() => {}} />,
    );
    expect(html).toContain("Edytuj");
    expect(html).toContain("Usuń");
    expect(html).not.toContain("<textarea");
  });

  it("validates drafts", () => {
    expect(scriptDraftError("  ")).not.toBeNull();
    expect(scriptDraftError("a".repeat(5001))).toContain("5000");
    expect(scriptDraftError("a".repeat(5000))).toBeNull();
  });
});

describe("ParticipantProfile script badge", () => {
  const base = { question_revision: 1, prompt: "P", response: "a", submitted_at: "t" };
  const profile = {
    id: "p",
    identifier: "i",
    status: "active" as const,
    responses: [
      { ...base, response_id: "r1", question_id: "q1", script: { content: "x", updated_at: "t" } },
      { ...base, response_id: "r2", question_id: "q2", script: null },
    ],
  };

  it("flags only responses with scripts", () => {
    expect(hasScript(profile.responses[0])).toBe(true);
    expect(hasScript(profile.responses[1])).toBe(false);
    const html = renderToStaticMarkup(<ParticipantProfile profile={profile} />);
    expect(html.match(/script-badge/g)).toHaveLength(1);
  });
});
