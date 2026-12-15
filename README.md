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
- **Meet Redline**: in each `.member` block, replace the name, role and bio, and remove the `is-placeholder` class and the `placeholder` badge. Swap the image `src` (and the matching thumbnail in `.banner-tabs`) for a turnaround still or render. Set `data-operative="/assets/img/members/x-operative.jpg"` to fill the Operative view with labelled concept art.
- **Music**: put files in `assets/audio/`, then set `data-src` (and optional `data-art`) on each track `<li>`. Nothing plays until the visitor clicks.
- Keep the Mochi capture and the opening POV reveal out of copy and clips.

## Japanese edition

Copy `index.html` to `ja/index.html`, set `<html lang="ja">`, translate the text, and uncomment the `hreflang="ja"` link in both pages. The CSS switches to a Japanese font stack automatically for `lang="ja"`, and the `JP` item in the header can become a link to `/ja/`.
