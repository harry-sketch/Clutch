# Clutch launch video

A ~36 s hype trailer for Clutch, built in code with [Remotion](https://www.remotion.dev).
Two cuts come from the same scenes:

| Composition            | Size              | Length               |
| ---------------------- | ----------------- | -------------------- |
| `ClutchLaunch`         | 1920×1080, 30 fps | 1069 frames (35.6 s) |
| `ClutchLaunchVertical` | 1080×1920, 30 fps | 1069 frames (35.6 s) |

This folder is deliberately **outside** the Bun workspaces (`apps/*`, `packages/*`).
It has its own `package.json` and `package-lock.json`, so the root `bun.lock`
and the web/extension builds are untouched. Use `npm` here, not `bun`.

## Preview

```bash
cd marketing/launch-video
npm install
npx remotion studio
```

The Studio opens in the browser. Pick `ClutchLaunch` or `ClutchLaunchVertical`
in the left sidebar. Turn on the `showBeatGrid` prop in the right panel to see a
bar/beat counter that flashes yellow on every beat.

## Render

```bash
npm run render            # both cuts
npm run render:main       # out/clutch-launch-1920x1080.mp4
npm run render:vertical   # out/clutch-launch-1080x1920.mp4
```

Renders are H.264 (CRF 16, yuv420p) and land in `out/`, which is gitignored.
Rendering needs a local Chrome Headless Shell, which Remotion downloads on first use.

## Swap copy and URL

All on-screen text lives in [`src/copy.ts`](src/copy.ts): the CTA URL
(`clutch.example` is a placeholder), the button label, the tagline, the
market question and its numbers, the chat lines, the round questions, the
ticker items and the fine print. Edit it and re-render. Nothing else needs
to change for copy edits.

Design tokens are in [`src/theme.ts`](src/theme.ts) and
[`src/style.css`](src/style.css), copied from `apps/web/src/styles/globals.css`.

## Beat grid and music

Every cut sits on a **128 BPM** grid, starting on the downbeat at frame 0.

- 1 beat = 60 / 128 s = 0.46875 s = **14.0625 frames** at 30 fps
- 1 bar (4 beats) = 1.875 s = 56.25 frames
- Beat `n` starts at frame `round(n × 14.0625)` (see `b()` in [`src/beat.ts`](src/beat.ts))

| Section                                                 | Beats | Bars   | Starts at | Frame |
| ------------------------------------------------------- | ----- | ------ | --------- | ----- |
| 1. Cold open: live tiles, chat, viewer counter          | 0–8   | 1–2    | 0:00.000  | 0     |
| 2. Title slam: EVERY MOMENT IS A MARKET.                | 8–14  | 3–4½   | 0:03.750  | 113   |
| 3. Side panel on stream, AI reads chat, market drops    | 14–24 | 4½–6   | 0:06.563  | 197   |
| 4. Odds swing, BACK YES, countdown race                 | 24–36 | 7–9    | 0:11.250  | 338   |
| 5. Trading closed, checkpoint, RESOLVED: YES, payout    | 36–46 | 10–11½ | 0:16.875  | 506   |
| 6. Montage: rounds, feed flips, 4 streams, rapid rounds | 46–60 | 12–15  | 0:21.563  | 647   |
| 7. CTA: logo, BET THE MOMENT., Add to Chrome            | 60–76 | 16–19  | 0:28.125  | 844   |

Inside each section, hits land on whole or half beats (word slams, odds snaps,
the BACK YES tap at beat 27.75, the checkpoint shutter at beat 38.5). The
biggest hits, good places for drops or risers in the track:

- beat 6: cut to the "CLUTCH??" chat quotes
- beat 8: title words start (one per beat)
- beat 28.5: "BACKED YES" confirm
- beat 41: RESOLVED: YES
- beat 60: logo slam into the CTA

To add music:

1. Use a track you have the rights to (no copyrighted music in the repo).
   Cut or pick it at 128 BPM with the first downbeat at 0:00, ideally ~36 s long.
2. Put it in `public/`, e.g. `public/music.mp3` (`public/*.mp3` and `public/*.wav` are gitignored).
3. Set the `music` prop to `"music.mp3"`, either in the Studio props panel or on the CLI:

   ```bash
   npx remotion render ClutchLaunch out/clutch-launch-1920x1080.mp4 --props='{"orientation":"landscape","showBeatGrid":false,"music":"music.mp3"}'
   ```

With `music` empty (the default) the video renders silent.

If your track is not exactly 128 BPM, change `BPM` in `src/beat.ts`. All
timings are written in beats, so the whole edit stretches to the new tempo.

## How it is built

- `src/Video.tsx`: the seven sections as `<Sequence>`s on the beat grid, plus
  scanlines, the beat counter and the audio slot.
- `src/scenes/`: one file per section. Each scene reads `useLayout()` and
  reflows for the vertical cut.
- `src/product/`: static copies of the real UI (`OddsBar`, `MarketCard`,
  `RunOfShow`, trade panel, extension side panel), using the same Tailwind
  classes as `apps/web` and `apps/extension`. They render at true CSS size and
  are scaled up with `<Product scale>`.
- `src/stream/`: synthetic "live stream" pictures (pitch, racer, stage, desk
  silhouette, space shooter) and an unbranded player. There is no real footage,
  no faces, and no platform logos; streams are labelled only "LIVE".
- `src/fx/`: camera (zoom punch, shake), whip/zoom shot transitions, RGB-split
  glitch, flashes, speed lines, odometer number roll, ticker, square confetti.

## Guardrails

- Claims stay truthful: the video says devnet and test USDC, and shows no
  promise of winnings. The payout shown (10 USDC at 54¢ → 18.52) is the
  product's own share math on a devnet market.
- No creator footage, faces or likenesses, and no YouTube or other platform
  branding.
