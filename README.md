# Survive The City 2

An improved version of [Survive the city](https://github.com/abwashere/survive-the-city), my first game.
It is still absolutely not serious.

Get to university, then to the office, then back home before the time runs out,
and avoid your exes and your mother-in-law on the way: they stress you out and waste your time.

Built with HTML, CSS and vanilla JavaScript (ES modules, canvas). No dependencies, no build step.

## Play locally

ES modules do not load from `file://`, so serve the folder with the included dev server
(plain `python3 -m http.server` works too, but browsers then cache old files after an edit):

```bash
python3 dev-server.py
```

Then open http://localhost:8642.

Controls: **Z Q S D** (AZERTY), **W A S D** (QWERTY) or the **arrow keys**. Keys can be held down.
**P** or **Escape** pauses the game (there is also a PAUSE button).
On touch screens, an on-screen pad appears under the board (or beside it, with the phone in landscape).

To try it on a phone on the same Wi-Fi, run `python3 dev-server.py --lan` and open `http://<your-computer-ip>:8642` (`ipconfig getifaddr en0` gives the IP on a Mac).

## What changed since version 1

### Look: "Neon Arcade"

A 1980s arcade cabinet look: night-purple grid, pink and cyan neons, the pixel font
Press Start 2P for titles, numbers and buttons, and VT323 for reading text.

- Arcade HUD: player, stress gauge (10 blocks, red in the last third), time in big yellow digits
  (blinking red under 15 s), level.
- Quest tracker above the board (UNI › JOB › HOME): the next goal flashes, reached ones turn green.
- The board gets a neon frame and a CRT look (scanlines, vignette).
- Dialog boxes with portrait, speaker name and a blinking ▼, instead of 12 px bubbles.
- Landing page as an arcade menu: level cursor ▶ (also with ↑ / ↓) and a blinking PRESS START.

### Gameplay

| Level | Time | Stress limit | Version 1 |
| --- | --- | --- | --- |
| CHILL | 150 s | 200 | 90 s, 100 |
| CHALLENGING | 120 s | 160 | 90 s, 100 |
| HAAAARD | 100 s | 130 | 90 s, 100 |

- The stress counter shows the level's limit (`40 / 200`), and the heroine's face changes at the same share of it as before.
- Each reached place plays a burst on the map (neon shock rings, pixel sparks, "UNI CLEAR!"),
  its quest step pops, and it then stays faded with a green check badge.
  Reaching home plays the burst before the win screen.
- The player's name is remembered in the browser (localStorage), so RESET or a new visit
  does not ask for it again. Emptying the field forgets it.
- Pause with the PAUSE button, P or Escape: the clock, bots and music stop.
  The game also pauses by itself when the tab or the app is left (on a phone, for example).

### Bugs fixed

- The game never started on current browsers: images were read through `event.path`, which browsers removed.
- The animation kept running after a win, so meetings, dialogues and GIFs kept firing behind the end screen.
- Music did not stop on a win (`sound.pause` was never called).
- The timer kept running while the tab was hidden, although the bots were frozen. Time now pauses with the tab.
- Game speed depended on the screen refresh rate: on a 120 Hz screen bots moved twice as fast.
- The player and bots could leave the board; bots spawned partly off-screen or right on the player.
- Two places could overlap, so reaching the office could also count as reaching home.
- Every key that was not a move key opened an `alert()` popup.
- Moving only worked with key repeat (`keypress`); arrow keys did not work at all.
- Lines of dialogue from an earlier meeting could be appended to the next one.
- The stress counter showed "100" in one place and "I CAN'T !" in another, and only refreshed once a second.
- The time could show negative values.
- The VT323 font never loaded (`@import` placed after a CSS rule is ignored).
- The difficulty was read back from the button text; the selected level is now kept in code and shown on the button.
- An empty name left blank spaces in the story; it now defaults to JANE DOE.
- The web manifest pointed to icons that did not exist and had no name.
- The mother-in-law sprite was stretched; sprites now keep their proportions.

### Mobile

- The layout is fluid: the board scales with the screen while the game keeps its 780×415 coordinates.
- A touch pad (hold to move, two fingers for diagonals) appears on touch screens; the keyboard rules are hidden on touch-only devices.
- Phones in landscape get a side-by-side layout where the board is sized from the screen height, so it is never cut off.
- Buttons are at least 44 px tall, double-tap zoom and long-press menus are disabled on the pad, and the page no longer hides overflow (it used to cut the game off on small screens).

### Security hardening

- **No HTML injection**: the player's name was inserted with `innerHTML`. All text is now set with `textContent`, and the name is filtered (letters, digits, spaces, `.'-`, 15 characters max) whatever the input field allows.
- **No third-party code**: Font Awesome (a script from a CDN) and icons8 images are replaced by local SVGs. The only external resource left is Google Fonts (CSS and font files, no script).
- **Content Security Policy** in `index.html`: only this site's own scripts, images and sounds; no inline script, no `eval`, no plugins, no form submission, no `<base>` hijacking.
- **`_headers`** for hosts that support it (Netlify, Cloudflare Pages): the same CSP plus `frame-ancestors 'none'`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and HSTS.
- External links open with `rel="noopener noreferrer"`.
- Music no longer autoplays; it starts when the player clicks "GOT IT !".

### Code

The code is split by responsibility: `config.js` (all tunable values), `game.js` (game loop and rules),
`entities.js` (player, bots, places), `input.js`, `ui.js` (every DOM write), `audio.js` and `utils.js`.
The circular import between `app.js` and the player module is gone, and debug `console.log` calls are removed.
