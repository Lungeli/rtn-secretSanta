# RTN FG Secret Santa

A zero-backend, zero-database Secret Santa web app built with **Next.js (App Router)**, **JavaScript**, and **Tailwind CSS**. Everything (pairing, encoding, decoding) happens in the browser.

## How it works

1. **Organizer** opens the admin page (`/`), enters the participants, a minimum budget, date, and an optional note, then taps **Generate Pairings**.
2. Each participant gets a personal **Copy Link** button. The organizer never sees who got whom, so they can take part in the draw too.
3. **Participants** open their link (`/reveal#s=<token>`), tap the wax seal, and the envelope opens to show their match.

## Privacy

- No API routes, server actions, or database.
- Each participant's match (`{ giver, receiver, eventTitle, budget, date, note }`) is JSON, then UTF-8, then XOR-ciphered, then URL-safe Base64, and placed in the URL **hash fragment**. Browsers never send the fragment to a server, so it doesn't appear in server logs.
- The XOR key ships in the client bundle, so this is obfuscation rather than strong encryption. Anyone with the source can decode a link they hold. It stops casual peeking, not a determined attacker.

## Features

- Derangement shuffle (nobody draws themselves) using `crypto.getRandomValues` and randomized backtracking.
- Optional exclusions (e.g. couples), applied both ways. If no valid draw exists, the app says so.
- Spoiler-free admin view: only "Copy Link" / "Copied" per participant.
- Draft autosave to `localStorage` (key `rtnfg_santa_draft`, debounced). A refresh restores the Copy Link view. Drafts expire after 14 days.
- **Reset / Start Over** clears the draft and returns to a blank form.
- Mobile-first UI with an animated envelope reveal.

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

Requires Node.js 18.17 or newer.

## Project structure

```text
src/
├── app/
│   ├── layout.jsx          # Global layout
│   ├── globals.css         # Tailwind entry
│   ├── page.jsx            # Admin setup & link generator
│   └── reveal/
│       └── page.jsx        # Participant match reveal
├── components/
│   ├── Logo.jsx            # Renders rtn_logo.png
│   ├── rtn_logo.png
│   └── seal.png            # Wax seal on the envelope
└── utils/
    └── secretSanta.js      # Pairing, exclusions, encode/decode
```

## Notes

- Re-drawing is done by resetting. Old links stop matching the new draw once you start over, so share only the latest set.
- After pairings are generated, the form is locked so the links can't drift out of sync with what's on screen.
- Links include the organizer's origin, so deploy to your final domain before generating links you intend to send.

---

Made by Magical &lt;3
