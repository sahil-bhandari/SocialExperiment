import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.schedule_buffer import choose_organization, channel_for_service, pick_assets, MAX_MEDIA_FILES
from scripts.buffer_api import gql_string, BufferAPIError


def test_pick_assets_allows_up_to_four_media_files():
    two = pick_assets({
        "slug": "arrival-kannivia",
        "media_files": [
            "assets/posts/arrival-kannivia.png",
            "assets/posts/arrival-kannivia-02-about.png",
        ],
    })
    assert len(two) == 2
    assert all(item["kind"] == "image" for item in two)

    four = pick_assets({
        "slug": "four-slides",
        "media_files": ["assets/posts/arrival-kannivia.png"] * MAX_MEDIA_FILES,
    })
    assert len(four) == 4


def test_pick_assets_rejects_more_than_four_media_files():
    try:
        pick_assets({
            "slug": "too-many",
            "media_files": ["assets/posts/arrival-kannivia.png"] * (MAX_MEDIA_FILES + 1),
        })
    except BufferAPIError as exc:
        assert "maximum supported per post is 4" in str(exc)
    else:
        raise AssertionError("Expected >4 media files to be rejected")


def test_choose_organization_requires_id_when_multiple_exist():
    orgs = [{"id": "a", "name": "One"}, {"id": "b", "name": "Two"}]
    assert choose_organization(orgs, "b")["name"] == "Two"


def test_choose_organization_accepts_only_single_org_without_override():
    assert choose_organization([{"id": "a", "name": "One"}], None)["id"] == "a"


def test_channel_for_service_fails_when_ambiguous():
    channels = [
        {"id": "1", "service": "instagram", "name": "Main"},
        {"id": "2", "service": "instagram", "name": "Other"},
    ]
    try:
        channel_for_service(channels, "instagram")
    except Exception as exc:
        assert "More than one" in str(exc)
    else:
        raise AssertionError("Expected ambiguity to be rejected")


def test_graphql_string_escapes_quotes_and_newlines():
    original = 'hello "world"\n'
    assert json.loads(gql_string(original)) == original
