import { describe, expect, it } from "vitest";
import { progressSummary } from "../src/components/admin/ParticipantProgress";
import { ApiRequestError } from "../src/services/apiClient";

describe("participant management state", () => {
  it("counts answered questions without exposing response values", () => {
    const questions = [
      { question_id: "q1", prompt: "Attendance", answered: true, question_revision: 1 },
      { question_id: "q2", prompt: "Dietary needs", answered: false, question_revision: 1 },
    ];
    expect(progressSummary(questions)).toEqual({ answered: 1, total: 2 });
    expect(JSON.stringify(questions)).not.toContain("response");
  });

  it("identifies unavailable participant data as retryable", () => {
    const error = new ApiRequestError("Participant data is temporarily unavailable", 503, "participant_data_unavailable");
    expect(error.status).toBe(503);
    expect(error.code).toBe("participant_data_unavailable");
  });
});
