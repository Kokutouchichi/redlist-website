# REDLIST website

One-page reveal site for playredlist.com. Plain static HTML, CSS and JS: no build step.
Hosted on Vercel (Hobby). Every push to `main` goes live; every pull request gets its own preview link.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | All page copy (English edition) |
| `assets/css/site.css` | Styles |
| `assets/js/site.js` | Slider, clips, audio player, signup |
| `assets/js/config.js` | **Discord, email signup and Steam links** |
| `assets/img/` | Logo, key art, member images, icons |
| `assets/clips/` | Gameplay preview loops (add here) |
| `assets/audio/` | Songs and excerpts (add here) |

## Swapping in real content

- **Discord / email signup / Steam**: fill in `assets/js/config.js`. Empty values keep the button in "coming soon" mode, and the Steam button in the hero stays hidden until `steamUrl` is set. Never put grant-build links here.
- **Gameplay clips**: export short silent loops (3 to 8 s, MP4 H.264, about 1280px wide, under ~4 MB), put them in `assets/clips/`, and set `data-src="/assets/clips/name.mp4"` on the matching `<video>` in `index.html`. Clips only load and play while on screen. Change `data-label` on the `.clip` (e.g. "Prototype footage", "In-engine") so prototype footage stays labelled.
- **Meet Redline**: one `.slot` per member (Headlock, Mamlambo, Mochi, Velvet) inside a fixed slanted strip. Collapsed slots show `assets/img/members/<name>-portrait.jpg` (face from the character sheet); the open slot shows `<name>-action.jpg`. Tweak `object-position` on the action `<img>` to reframe, and `--accent` on each slot for its colour. Edit callsign, roles and bio inside `.slot-body`.
- **Music**: files live in `assets/audio/`; each track `<li>` has `data-src` and optional `data-art`. Nothing plays until the visitor clicks. The hero play button plays the track whose `data-id` matches its `data-intro-play` (currently `redline-sample`).
  Current excerpts (2 s fade in, 4 s fade out, 160 kbps), cut from the full masters:
  - Take It to the Redline: sample supplied by the team (also on the hero play button)
  - Three Go In, Four Come Out: 3:04 to 3:46
  - Count Again: 2:16 to 2:56
  - After Dark: full track (intro)
  To re-cut: `ffmpeg -ss START -t LENGTH -i master.mp3 -af "afade=t=in:st=0:d=2,afade=t=out:st=LENGTH-4:d=4" -b:a 160k out.mp3`
- Keep the Mochi capture and the opening POV reveal out of copy and clips.

## Japanese edition

Copy `index.html` to `ja/index.html`, set `<html lang="ja">`, translate the text, and uncomment the `hreflang="ja"` link in both pages. The CSS switches to a Japanese font stack automatically for `lang="ja"`, and the `JP` item in the header can become a link to `/ja/`.
