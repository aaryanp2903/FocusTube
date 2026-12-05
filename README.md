# YouTube Focus Mode

A Chrome/Edge extension that hides Shorts, the home feed and suggested videos while you study,
and shows your session goal and timer.

## Install (under 5 minutes)
1. Download this repo: Code → Download ZIP, then unzip it.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `youtube-focus-mode` folder.
5. Pin the extension from the puzzle-piece menu, click it, and turn study mode on.

Shortcut: `Alt+Shift+F` turns study mode on or off.

## Features
- Study mode on/off from the toolbar button (badge shows "ON")
- Hides Shorts, the home feed, suggested videos, end screens and (optionally) comments
- A goal and timer per session that survive closing the tab and the browser
- A settings page to choose what gets hidden
- Weekly minutes studied

## How it handles the tricky parts
1. **YouTube changes pages without reloading.** Hiding is done with CSS rules keyed to
   attributes on `<html>`, so anything YouTube adds later is hidden the moment it appears.
   The script also re-applies on `yt-navigate-finish`, on back/forward, and on any URL change.
2. **YouTube changes its class names.** Selectors use YouTube's custom element names
   (`ytd-reel-shelf-renderer`), stable attributes (`is-shorts`, `page-subtype="home"`) and
   link targets (`a[href^="/shorts/"]`) instead of class names. If something breaks,
   only `content/hide.css` needs updating.
3. **The service worker goes to sleep.** The timer never runs in the background. The
   extension stores `startedAt` and `elapsedMs`, and every page calculates the time from
   those. Nothing is lost when the worker sleeps or the browser restarts.

## Test checklist
- [ ] Click through 10 videos in a row: suggestions stay hidden every time.
- [ ] Start a session, close the browser, reopen: the timer is still right.
- [ ] Open a `/shorts/...` link: it opens as a normal video.
- [ ] Toggle each setting with YouTube open: the page updates without a reload.
- [ ] Throttle the CPU in DevTools (Performance → CPU 6x slowdown): there's no flash of the feed.
- [ ] A friend installs it from GitHub in under 5 minutes.

## Go further
- Weekly report page built from `history` in `chrome.storage.local`
- A "5 more minutes" button that locks for an hour after use
- Icons + publishing on the Chrome Web Store