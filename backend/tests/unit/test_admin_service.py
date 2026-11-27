from app.services.admin_service import list_pages


def test_seeded_pages_are_ordered(client):
    pages = list_pages()
    assert [page["position"] for page in pages] == [1, 2]
