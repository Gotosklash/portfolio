---
title: ESP32 device monitor
summary: A small Wi-Fi board that will check whether my devices and websites are online, show their status on a live dashboard and send an alert when one goes down.
status: planned
order: 2
featured: false
role: ""
dates: Winter term

# Proposed, so the site labels these "Planned technologies".
technologies: [ESP32, C++, Wi-Fi, Live dashboard, Alerts]

categories: [Hardware, Embedded, IoT, Networking, Software, IT]

# No pictures yet, so the module draws this shape: chip, bars, network, code, laptop or core.
art: chip
images: []
demo: ""
repository: ""
---

## Problem

When a website or a device at home goes offline, I usually find out by trying to use it. This project will notice first.

## Approach

The plan needs only an ESP32 and a USB cable, because the board has Wi-Fi built in and needs no extra sensors. It will:

1. **Check** a short list of devices and websites every minute or so.
2. **Show** which ones are up, how quickly they answered and when they last went down.
3. **Alert** me after a few failed checks in a row, so one slow reply doesn't set it off.

It will also report on itself, with its Wi-Fi signal, free memory and how long it has been running. Which devices to watch and how the alerts are sent are still open.
