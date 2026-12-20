import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.schedule_buffer import choose_organization, channel_for_service
from scripts.buffer_api import gql_string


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
