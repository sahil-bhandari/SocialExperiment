import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.audit_content import audit_file


def test_idea_template_is_not_publishable_and_has_no_errors():
    path = ROOT / "content/stories/first-fieldnote.md"
    errors, notes = audit_file(path)
    assert errors == []
    assert any("idea record skipped" in note for note in notes)
