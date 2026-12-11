# ChatLingo — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **ChatLingo**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | ChatLingo — Local AI language conversation practice |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($19 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/chatlingo-lx/ |
| Web manifest URL | https://lm203688.github.io/chatlingo-lx/manifest.webmanifest |
| Package name | com.lxstudio.chatlingo |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/chatlingo-lx/ |

## Short description (39 chars, limit 100)

> Local AI language conversation practice

## Long description

Practice a language locally through role-play conversations. Pick a language, CEFR level, and scenario; chat with an AI partner using your own Gemini key, get correction hints and vocab cards, and build your personal phrase book with spaced-repetition review. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- Manual phrase book (up to 20/month) + AI conversations (up to 20/month)
- up to 20 AI conversations per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits ($19 once).

**FAQ**

- **Where is my data stored?** On your device in IndexedDB. Nothing is uploaded.
- **Does it use AI?** Yes — role-play conversations with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **Is there a free version?** Yes — manual phrase book (up to 20/month) and AI conversations (up to 20/month) are free. Pro removes the limits.
- **What does Pro cost?** $19 one-time, no subscription.

## Keywords (8)

language practice, language learning, conversation practice, cefr, role-play, phrase book, local, offline

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Pick a language, CEFR level (A1–C2), and scenario; role-play a conversation with an AI partner |
| `screenshots/02-shot2.png` | Correction hints and vocab cards after every exchange |
| `screenshots/03-shot3.png` | Personal phrase book: new phrases are saved automatically and reviewed with spaced repetition |
| `screenshots/04-shot4.png` | Manual phrase entry + CSV / JSON export in clean columns |
| `screenshots/05-shot5.png` | IndexedDB local storage — zero upload |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/chatlingo-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/chatlingo-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/chatlingo-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
