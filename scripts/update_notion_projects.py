#!/usr/bin/env python3
"""Render explicitly approved public Notion projects into the profile README."""

import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

START = "<!-- NOTION-PROJECTS:START -->"
END = "<!-- NOTION-PROJECTS:END -->"
NOTION_VERSION = "2025-09-03"
API = "https://api.notion.com/v1"
GH_OWNER = "UtakataKyosui"


def request_json(url, *, token=None, payload=None, github=False):
    headers = {"Accept": "application/vnd.github+json" if github else "application/json",
               "User-Agent": "utakata-profile-sync"}
    if token:
        headers["Authorization"] = ("Bearer " if not github else "Bearer ") + token
    if not github:
        headers["Notion-Version"] = NOTION_VERSION
    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as response:
        return json.load(response)


def plain_text(property_value):
    if not isinstance(property_value, dict):
        return ""
    kind = property_value.get("type", "")
    if kind in ("title", "rich_text"):
        return "".join(bit.get("plain_text", "") for bit in property_value.get(kind, []))
    if kind == "url":
        return property_value.get("url") or ""
    if kind == "status":
        return (property_value.get("status") or {}).get("name") or ""
    return ""


def clean(value, max_length=130):
    value = re.sub(r"\\s+", " ", value or "").strip()
    if len(value) > max_length:
        value = value[: max_length - 1] + "…"
    # HTML escaping also prevents Markdown raw HTML injection.
    return html.escape(value, quote=True).replace("|", "&#124;").replace("`", "&#96;")


def collect(notion_token, data_source_id, github_token):
    result = []
    cursor = None
    while True:
        body = {
            "page_size": 100,
            "filter": {"and": [
                {"property": "プロフィール掲載", "checkbox": {"equals": True}},
                {"property": "プライベート", "checkbox": {"equals": False}},
                {"property": "削除した？", "checkbox": {"equals": False}},
            ]},
        }
        if cursor:
            body["start_cursor"] = cursor
        response = request_json(f"{API}/data_sources/{data_source_id}/query",
                                token=notion_token, payload=body)
        result.extend(response.get("results", []))
        if not response.get("has_more"):
            break
        cursor = response.get("next_cursor")
        if not cursor:
            raise ValueError("Notion pagination cursor missing")

    projects = []
    for row in result:
        props = row.get("properties") or {}
        title = plain_text(props.get("リポジトリ名"))
        url = plain_text(props.get("URL"))
        parsed = urllib.parse.urlparse(url)
        parts = parsed.path.strip("/").split("/")
        # URLs must be exactly this user's public GitHub repositories.
        if (parsed.scheme != "https" or parsed.netloc.lower() != "github.com"
                or len(parts) != 2 or parts[0].lower() != GH_OWNER.lower()
                or not re.fullmatch(r"[A-Za-z0-9_.-]+", parts[1])):
            continue
        repo_name = parts[1]
        if repo_name.lower() == GH_OWNER.lower():
            continue
        try:
            gh = request_json(
                f"https://api.github.com/repos/{GH_OWNER}/{urllib.parse.quote(repo_name)}",
                token=github_token, github=True)
        except urllib.error.HTTPError as err:
            if err.code == 404:
                continue
            raise
        if gh.get("private") or gh.get("archived") or gh.get("fork"):
            continue
        if (gh.get("owner") or {}).get("login", "").lower() != GH_OWNER.lower():
            continue
        projects.append({
            "name": title or repo_name,
            "url": gh.get("html_url") or url,
            "description": plain_text(props.get("説明")) or "説明未設定",
            "status": plain_text(props.get("開発進捗")) or "未設定",
        })
    projects.sort(key=lambda x: x["name"].casefold())
    return projects[:8]


def render(projects):
    if not projects:
        return "_現在、Notion で公開指定されたプロジェクトはありません。_"
    lines = ["| Project | Description | Status |", "| :-- | :-- | :-- |"]
    for p in projects:
        lines.append(f"| [{clean(p['name'], 80)}]({p['url']}) | "
                     f"{clean(p['description'])} | {clean(p['status'], 40)} |")
    return "\n".join(lines)


def replace_region(current, generated):
    if current.count(START) != 1 or current.count(END) != 1:
        raise ValueError("README marker missing or duplicated")
    left, remainder = current.split(START, 1)
    _, right = remainder.split(END, 1)
    return left + START + "\n" + generated + "\n" + END + right


def main():
    notion = os.environ["NOTION_TOKEN"]
    source = os.environ["NOTION_DATA_SOURCE_ID"]
    github = os.environ.get("GITHUB_TOKEN")
    source_file = Path("README.md")
    before = source_file.read_text(encoding="utf-8")
    # Validate markers before network traffic.
    replace_region(before, "")
    projects = collect(notion, source, github)
    after = replace_region(before, render(projects))
    if after != before:
        source_file.write_text(after, encoding="utf-8")
        print(f"Updated README with {len(projects)} public Notion projects")
    else:
        print("README is already up-to-date")


if __name__ == "__main__":
    try:
        main()
    except (KeyError, ValueError, OSError, urllib.error.URLError) as error:
        print(f"Notion README sync failed: {type(error).__name__}", file=sys.stderr)
        sys.exit(1)
