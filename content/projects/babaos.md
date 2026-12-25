---
title: BabaOS
summary: A home screen I made for my TV stick, with weather that moves. Snow falls behind the clock, piles up on the app dock and slides off.
status: built
order: 4
more: true                 # listed behind "View more" instead of on the home page
role: ""
dates: "2026"

technologies: [Java, Android TV, Android SDK, Bash]

categories: [Software, Android, TV, UX design, Animation]

images:
  - src: ./images/babaos-snow.jpg
    alt: "The BabaOS home screen at night: a large glass clock over the Toronto skyline, with snow falling and settling on the row of apps"
  - src: ./images/babaos-home.jpg
    alt: "The same home screen, showing the date, the clock and a dock with Netflix, Prime Video, YouTube and Baba TV"
  - src: ./images/babaos-leaves.jpg
    alt: "The autumn setting, with leaves falling over a mountain lit by the last of the sun"
  - src: ./images/babaos-lake.jpg
    alt: "The Still Lake wallpaper, with the clock standing behind the mountains"
  - src: ./images/babaos-settings.jpg
    alt: "The wallpaper settings: a grid of twelve wallpapers with Toronto Nights selected"

# A silent clip in public/. The first picture above shows until it plays.
video:
  file: media/babaos-snow.mp4
  alt: "The BabaOS home screen with snow falling, building up along the dock and sliding off"

demo: ""
repository: "https://github.com/Gotosklash/BabaOS"
---

## Problem

I wanted a TV home screen that is fast, simple and free of ads: the time, my apps and something nice to look at.

## Approach

BabaOS is an Android TV app that takes over as the Home screen. It opens on a clock, a wallpaper and a dock of apps, all controlled with the normal remote.

- **Seasons:** leaves, snow, sunshine or rain, picked by hand or by the month.
- **Wallpapers:** twelve, and in one of them the clock stands behind the mountains.
- **Apps:** hold OK on an app to move it or hide it.
- **Settings:** clock style, wallpaper, sleep screen and more, without leaving the app.
- **Baba TV:** a small player for channel lists you add yourself.

## Implementation

It is written in plain Java with the Android SDK and no app framework. A short Bash script builds it.

A TV stick has a slow processor, so most of the work went into doing less:

- The layout is worked out once. After that, only position, size and transparency change.
- The blur and glass are drawn once for each wallpaper, away from the main thread, then reused as pictures.
- The snow makes no new objects while it runs, and it stops when Home isn't on screen.

## Challenges

**Making snow settle.** The flakes don't just fall past. The dock keeps track of how deep the snow is along its edge, and when enough has gathered a piece slides off.

**Being the Home screen.** If a Home app crashes, the TV has nowhere to go. After three failed starts in a row, BabaOS opens a plain recovery screen instead.

## Outcome

It runs as the Home screen on my own Xiaomi TV stick. When I measured it there on December 24, 2026, moving across the apps had no late frames, and opening Settings had one.

It is still version 0.1. The weather shown is sample data, Baba TV forgets its channels when it closes, and I haven't tested it over long stretches yet.
