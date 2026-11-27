from app.services import statistics_repository


def test_statistics_repository_round_trips_configuration(client):
    assert statistics_repository.get_configuration("current") is None
    assert statistics_repository.validate_question_ids(["question-1"]) == 1
    statistics_repository.upsert_configuration(
        "config-1", "current", ["question-1"], {"average": True}, "2026-01-01T00:00:00+00:00", 1
    )
    row = statistics_repository.get_configuration("current")
    assert row is not None
    assert row.id == "config-1"
    assert row.selected_question_ids == ["question-1"]
