#!/usr/bin/env python3
"""Small Buffer GraphQL and media-upload client used by VERAVIA's scheduler."""
from __future__ import annotations

import base64
import mimetypes
import os
from pathlib import Path
from typing import Any

import requests

GRAPHQL_URL = "https://api.buffer.com"
UPLOAD_URL = "https://uploads.buffer.com/uploads"


class BufferAPIError(RuntimeError):
    pass


def api_key() -> str:
    token = os.getenv("BUFFER_API_KEY", "").strip()
    if not token:
        raise BufferAPIError("BUFFER_API_KEY is not set. Add it as a local environment variable or GitHub Actions secret.")
    return token


def graphql(query: str, token: str | None = None) -> dict[str, Any]:
    response = requests.post(
        GRAPHQL_URL,
        headers={
            "Authorization": f"Bearer {token or api_key()}",
            "Content-Type": "application/json",
        },
        json={"query": query},
        timeout=45,
    )
    if response.status_code >= 400:
        raise BufferAPIError(f"Buffer API returned HTTP {response.status_code}: {response.text[:1000]}")
    try:
        payload = response.json()
    except ValueError as exc:
        raise BufferAPIError("Buffer API returned a non-JSON response.") from exc
    if payload.get("errors"):
        raise BufferAPIError(f"Buffer GraphQL errors: {payload['errors']}")
    if "data" not in payload:
        raise BufferAPIError(f"Unexpected Buffer API response: {payload}")
    return payload["data"]


def get_organizations() -> list[dict[str, Any]]:
    data = graphql("query GetOrganizations { account { organizations { id name } } }")
    return data.get("account", {}).get("organizations", [])


def get_channels(organization_id: str) -> list[dict[str, Any]]:
    query = f'''query GetChannels {{
      channels(input: {{ organizationId: {gql_string(organization_id)} }}) {{
        id name displayName service type isQueuePaused hasActiveMemberDevice
      }}
    }}'''
    return graphql(query).get("channels", [])


def gql_string(value: str) -> str:
    """Return a safe GraphQL string literal."""
    import json
    return json.dumps(value, ensure_ascii=False)


def upload_asset(path: Path, organization_id: str, token: str | None = None) -> dict[str, Any]:
    """Upload one file with Buffer's documented single-request tus flow (<=100 MB)."""
    path = path.resolve()
    if not path.is_file():
        raise BufferAPIError(f"Media file not found: {path}")
    size = path.stat().st_size
    if size <= 0:
        raise BufferAPIError(f"Media file is empty: {path}")
    if size > 100 * 1024 * 1024:
        raise BufferAPIError(f"Media file exceeds the single-request 100 MB upload limit: {path.name}")

    filename_b64 = base64.b64encode(path.name.encode("utf-8")).decode("ascii")
    org_b64 = base64.b64encode(organization_id.encode("utf-8")).decode("ascii")
    headers = {
        "Authorization": f"Bearer {token or api_key()}",
        "Tus-Resumable": "1.0.0",
        "Content-Type": "application/offset+octet-stream",
        "Upload-Length": str(size),
        "Upload-Metadata": f"filename {filename_b64},organizationId {org_b64}",
    }
    with path.open("rb") as media:
        response = requests.post(UPLOAD_URL, headers=headers, data=media, timeout=(30, 300))
    if response.status_code not in (200, 201, 204):
        raise BufferAPIError(f"Buffer media upload failed (HTTP {response.status_code}): {response.text[:1000]}")
    try:
        asset = response.json()
    except ValueError as exc:
        raise BufferAPIError("Buffer media upload did not return a JSON asset response.") from exc
    if not asset.get("id"):
        raise BufferAPIError(f"Buffer upload response did not contain an asset id: {asset}")
    return asset


MAX_ASSETS_PER_POST = 4


def create_post(
    *, text: str, channel_id: str, scheduling_type: str = "automatic",
    asset: dict[str, str] | None = None,
    assets: list[dict[str, str]] | None = None,
    service: str | None = None,
    instagram_type: str = "post",
    mode: str = "addToQueue",
    due_at: str | None = None,
    token: str | None = None,
) -> dict[str, Any]:
    """Queue or schedule a post with 0..4 assets ({'kind': 'image'|'video'|'document', 'id': '...'})."""
    if scheduling_type not in {"automatic", "notification"}:
        raise BufferAPIError(f"Unsupported scheduling type: {scheduling_type}")
    if mode not in {"addToQueue", "shareNow", "customScheduled"}:
        raise BufferAPIError(f"Unsupported Buffer post mode: {mode}")
    due_arg = f", dueAt: {gql_string(due_at)}" if (due_at and mode == "customScheduled") else ""
    items: list[dict[str, str]] = list(assets) if assets is not None else ([asset] if asset else [])
    if len(items) > MAX_ASSETS_PER_POST:
        raise BufferAPIError(f"Too many assets ({len(items)}); maximum supported is {MAX_ASSETS_PER_POST}.")
    assets_arg = ""
    if items:
        rendered: list[str] = []
        for item in items:
            kind = item.get("kind", "").lower()
            if kind not in {"image", "video", "document"} or not item.get("id"):
                raise BufferAPIError("Asset must include kind=image|video|document and a non-empty id.")
            rendered.append(f"{{ {kind}: {{ id: {gql_string(item['id'])} }} }}")
        assets_arg = f", assets: [{', '.join(rendered)}]"
    metadata_arg = ""
    if (service or "").lower() == "instagram":
        ig_type = instagram_type.lower()
        if ig_type not in {"post", "story", "reel"}:
            raise BufferAPIError(f"Unsupported Instagram post type: {instagram_type}")
        metadata_arg = f", metadata: {{ instagram: {{ type: {ig_type}, shouldShareToFeed: true }} }}"
    query = f'''mutation CreatePost {{
      createPost(input: {{
        text: {gql_string(text)},
        channelId: {gql_string(channel_id)},
        schedulingType: {scheduling_type},
        mode: {mode}{due_arg}{assets_arg}{metadata_arg}
      }}) {{
        ... on PostActionSuccess {{ post {{ id text dueAt assets {{ id mimeType }} }} }}
        ... on MutationError {{ message }}
      }}
    }}'''
    result = graphql(query, token=token).get("createPost", {})
    if result.get("message"):
        raise BufferAPIError(result["message"])
    post = result.get("post")
    if not post:
        raise BufferAPIError(f"Unexpected createPost result: {result}")
    return post


def media_kind(path: Path) -> str:
    mime, _ = mimetypes.guess_type(path.name)
    if mime and mime.startswith("image/"):
        return "image"
    if mime and mime.startswith("video/"):
        return "video"
    if mime == "application/pdf":
        return "document"
    raise BufferAPIError(f"Unsupported media type for Buffer: {path.name}")
