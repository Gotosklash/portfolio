---
title: TechMatch
summary: Say what you need a device for and what you can spend. TechMatch suggests up to three that fit, and shows how each one scored.
status: in-progress        # planned, in-progress or built
order: 1                   # lower numbers come first
featured: true             # true gives it the full-width module
role: "Solo project"
dates: ""                  # optional

technologies: [TypeScript, Next.js, React, SQLite, Node.js]

# Tags shown on the card. Add as many as you like.
categories: [Software, AI, Data, Web, Full stack, UX design]

images:
  - src: ./images/techmatch-results.jpg
    alt: "TechMatch results: Surface Laptop 13 as a strong match, 86 out of 100, with the reasons it fits"
  - src: ./images/techmatch-match.jpg
    alt: "The TechMatch home page: a box asking what you need the device to do, with budget, type and priorities beside it"
  - src: ./images/techmatch-devices.jpg
    alt: "The TechMatch devices page: phone cards with prices and sales, and filters on the left"

# Leave empty to hide the button.
demo: ""
repository: ""
---

## Problem

Someone buying a phone or laptop usually knows what they want it to do, not which specifications that means. Shop filters ask for the specifications.

TechMatch starts from the other end. You describe the use in your own words, set a budget, and get up to three devices with reasons.

## Approach

Matching runs in three steps:

1. **Understand.** Find the uses, device types and brands in the description, including things ruled out ("not Apple"), and fix common typing slips.
2. **Filter.** Keep devices with a known price inside the budget.
3. **Score.** Rate each need from 0 to 100, weight it, and show the working.

The default engine is a set of written rules, not a language model. The same request always gives the same answer, and every score can be explained. A model running on the same computer can re-rank the shortlist, but that is optional and off by default.

## Implementation

- **Interface:** Next.js and React, with pages for matching, browsing, comparing and price details.
- **Data:** a catalog file of 200 devices sold in Canada, loaded into SQLite through numbered migrations.
- **API:** requests are checked field by field, and the app refuses calls that come from other websites.
- **Price checks:** a separate script can re-read store prices. It follows each site's robots.txt and is switched off for now.

## Challenges

**Knowing what someone doesn't want.** "I own an iPhone" and "I want an iPhone" share the same words. The parser separates what a person wants from what they have, and from what they rule out.

**Not padding the list.** Three picks look better than one, but a weak third pick misleads. After the first pick, only devices that fit the request are shown.

**Trusting a price.** When a store's usual price moves by more than 15% between checks, the new figure is held back instead of being accepted straight away.

## Lessons

I thought the hard part would be finding the best device. It was knowing when to stop. Showing three picks felt generous until the third one was only there to fill the space.

It was the same at GOAT Tech: people trust you more when you say "just this one" and can tell them why.

## Outcome

TechMatch is still in progress. Checked on December 20, 2026: the matching, browsing and comparing pages work, the catalog holds 200 devices, and all 60 automated tests pass. It has no usage results to report yet.
