# krugozor-kr30-media

This repository holds the media files and the publication log for the **KR30** Instagram campaign of Krugozor (1–29 Dec 2026).

| Path | Contents |
|---|---|
| `media/` | The approved images and videos. Meta fetches them from here at publish time. |
| `media/replacements/` | D18 euro versions. These are used only after owner approval. |
| `publisher/` | The publishing script. It uses only the official Instagram API (Instagram Login). |
| `publisher/manifest_kr31.json` | The 87 scheduled items, with Europe/Brussels times and SHA-256 hashes. |
| `state/` | The publication log (`events.jsonl`, `publish_state.json`) and daily insights. |

The repository contains no tokens or passwords. The access token is injected by the session's network proxy and is never written here.

**Emergency stop:** send "KR30 STOP" in the Claude session. The publisher also refuses to publish while `state/STOP` exists.
