---
title: Plant watering system
summary: A sensor checks how dry the soil is, and a small pump waters the plant when it needs it. I built it in MATLAB first, then again in Java.
status: built
order: 6
more: true
role: "Solo project"
dates: "December 2023 and April 2024"

technologies: [MATLAB, Java, Arduino, Firmata4j]

categories: [Hardware, Embedded, Sensors, Software]

images:
  - src: ./images/plant-setup.jpg
    alt: "The watering setup on a desk with handwritten labels: Grove board, MOSFET relay, battery, moisture sensor, pump and water, tube, and a container for spills around the plant"
  - src: ./images/plant-system.png
    alt: "Diagram of the system: the moisture sensor and button feed the Grove board, which talks to the computer over USB and switches the pump through a MOSFET board powered by a 9V battery"
  - src: ./images/plant-flowchart.jpg
    alt: "The hand-drawn flowchart for the MATLAB version, showing the dry, wet and stop states and how the code moves between them"
  - src: ./images/plant-graphs.jpg
    alt: "Two MATLAB graphs of live moisture readings: dry soil on the left, reaching about 2.45, and wet soil on the right, staying under 2.15"

demo: ""
repository: "https://github.com/Gotosklash/Plant-Watering-System"
---

## Problem

Plants need steady moisture, and it is easy to forget to water them. This one checks its own soil and waters itself.

## How it works

A sensor in the soil sends a voltage that rises as the soil dries out. The code turns it into a reading, draws it on a live graph and decides what the pump should do.

It is a small state machine with three states: dry, wet and pumping. When the reading passes the dry limit the pump turns on, and when it drops below the wet limit the pump turns off. A button waters the plant by hand.

## From MATLAB to Java

The first version, from December 2023, runs in MATLAB and reads the soil five times a second.

In April 2024 I rebuilt it in Java. That version adds a small screen on the board that shows the moisture and whether the pump is on, and it runs the pump for seven seconds at a time.

## Challenges

**Two things at once.** In the Java version the button has to work while the program is also reading the sensor. My first attempt couldn't run both. The fix was to give the button its own thread and stop the two from using the pump at the same moment.

## Outcome

Both versions worked with a real plant. The dry and wet limits are set for my sensor and plant, so another setup would need its own.

I made them as the main projects for two first-year courses at York University, EECS 1011 and EECS 1021.
