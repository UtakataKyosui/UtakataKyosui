# Notion → GitHub Profile README

## Overview
The [Notion リポジトリ一覧](https://app.notion.com/p/c2c24c9b6d2f4ea78f1a244022e447d6) data source powers the **From Notion** section. It uses an explicit opt-in property: **プロフィール掲載** (checkbox, default unchecked). Other criteria: **プライベート** unchecked, **削除した？** unchecked. The repo URL must resolve to a public, non-archived, non-fork GitHub repository owned by UtakataKyosui. Only title, description, GitHub URL, and project status are copied; page body and other properties are never published.

## Setup (required before sync can run)
1. Create a Notion integration with read-content access and connect **only** the リポジトリ一覧 database to it.
2. Add the integration secret to repository **Settings → Secrets and variables → Actions → New repository secret**, named `NOTION_TOKEN`. Never put it in a commit.
3. In the Notion database, check **プロフィール掲載** only for entries you want to show publicly. Confirm each entry's **URL**, **プライベート**, and **削除した？** properties.
4. Open **Actions → Sync public Notion projects → Run workflow** to test. Runs also occur daily around 06:17 JST (GitHub schedules may be delayed).

The API uses Notion-Version 2025-09-03 and the data source ID configured in the workflow. GitHub Actions does not directly receive Notion change webhooks: changes are reflected at the **next scheduled run**, not instantly.

## Local verification
```sh
python -m unittest discover -s tests -v
export NOTION_TOKEN='<local integration token>'
export NOTION_DATA_SOURCE_ID='5da250e6-1b53-4c2b-9689-999f0a3658e6'
python scripts/update_notion_projects.py
```

## Safety and maintenance
- The renderer replaces only the `NOTION-PROJECTS` markers in README.md. Missing/duplicate markers cause failure.
- API failures exit without writing anything. Repeated identical runs create no commit.
- Only README.md is staged by the workflow. If a protected branch denies the bot's push, do not disable protection: adopt a PR-based update workflow instead.
- Public GitHub scheduled workflows can be automatically disabled after 60 days without repository activity. Re-enable the workflow in Actions if necessary.
- Keep Notion integration permissions limited. Rotate/revoke the secret if exposed.
- Existing contribution graph Actions remain separate.
