#!/usr/bin/env python3
"""List Buffer organizations and channels without exposing API credentials."""
from __future__ import annotations

import argparse
import json

try:
    from scripts.buffer_api import get_channels, get_organizations
except ModuleNotFoundError:
    from buffer_api import get_channels, get_organizations


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON")
    args = parser.parse_args()
    organizations = get_organizations()
    result = []
    for org in organizations:
        result.append({
            "organization_id": org["id"],
            "organization_name": org.get("name", ""),
            "channels": get_channels(org["id"]),
        })
    if args.json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        for org in result:
            print(f"\nOrganization: {org['organization_name']}  ID: {org['organization_id']}")
            for ch in org["channels"]:
                print(f"  - {ch.get('service')} | {ch.get('type')} | {ch.get('name') or ch.get('displayName')} | ID: {ch['id']} | queue_paused={ch.get('isQueuePaused')}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
