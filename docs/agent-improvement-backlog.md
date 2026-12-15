# Rescue Notice research and improvement backlog

Last reviewed: 15 December 2026

This backlog separates verified evidence from creator claims and design hypotheses. Views are a discovery signal, not proof that an idea will help Rescue Notice customers. No tax, benefits, water or energy policy content was changed in this iteration.

## Ranked backlog

| Rank | Customer problem | Expected impact | Confidence | Effort | Evidence and status | Measurable acceptance criteria |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | People dealing with a stressful notice need to understand why a route or result was shown, and how to correct their inputs. | High: fewer abandoned or misunderstood checks. | High for accessible error handling; no customer outcome data yet. | Medium | W3C WCAG 2.2 SC 3.3.1 and GOV.UK Design System error-message guidance. | Every detected error is described in text, associated with its field, and included in a focused error summary; entered answers remain available; keyboard and screen-reader checks pass on desktop and mobile. |
| 2 | Customers need confidence that dated tax and household-bill guidance still matches current official sources. | High: reduces risk of stale or unsupported guidance. | High that the source trail must be current; freshness of each existing claim is not re-audited in this run. | Large | Project release checklist requires source-led content and safe stopping when uncertain. | For each supported route, record the official source URL, last checked date, matching product claim and test; unresolved mismatches block a content change. |
| 3 | People under time pressure may scan long guidance and miss the next action. | Medium: faster route finding and fewer missed steps. | Medium-low: creator framing is a claim; no Rescue Notice user study supports it yet. | Medium | TikTok scannability video below; GOV.UK guidance supports concise, field-specific messages. | In moderated tests with representative users, at least 4 of 5 find the correct next route without prompting; no reduction in comprehension of scope limits or official sources. |

## Active iteration

Restore trustworthy release feedback by checking the current candidate UI in pull requests and keeping the production smoke checks aligned with the committed build. The current source on main uses `motion-cockpit-2026-10-04`, `case-cockpit-2026-10-04`, and the plain-language government-finder CTA. The last main workflow run passed syntax, rule regression, static smoke, backend contract, live rule corpus and Auth endpoint checks, then failed because the HTTP and browser smoke assertions still expected older homepage text/build markers. This iteration updates those assertions and runs Playwright against the pull-request checkout; the production URL checks remain on pushes to main.

Acceptance: the pull-request browser job completes the finder, notice checker, utility and anonymous case journeys against the candidate build; the private utility controls appear after assessment and the route map returns after the auth redirect; uploads still require the customer's explicit PDF selection and save action. The main-push job continues checking the live deployment and protected backend contracts.

## Video research — 15 December 2026

### TikTok: scannability transformation

- **Direct video:** [@pixeldesignlab — “Redesigning a website for scannability”](https://www.tiktok.com/@pixeldesignlab/video/7402265721935334688)
- **Creator and date:** @pixeldesignlab; 12 August 2024 (older than the recent-trend window).
- **Reach:** Viral Hooks recorded 194.8K views, 12.5K likes and 171 comments on its indexed video page; these are third-party recorded figures, not a fresh TikTok count. It labels the video 2.2× its creator baseline.
- **Creator claim:** “Nobody reads your website, everyone just scans nowadays”; the clip demonstrates a before/after text-heavy design.
- **Evidence:** The clip is a design demonstration, not a user study. GOV.UK's current form-error guidance independently supports clear, concise messages that refer to the related question.
- **Hypothesis for Rescue Notice:** Clearer headings and action-first summaries may help people scan official guidance.
- **Unknowns and decision:** No Rescue Notice comprehension or route-finding data. A scannable layout must keep limitations, dates and official sources visible. Do not copy the Z-pattern or its styling without user evidence.

### TikTok: recent trend discovery

- **Direct video:** [@webloved video 7705918935475997974](https://www.tiktok.com/@webloved/video/7705918935475997974)
- **Creator and date:** @webloved; Viewlify listed it as 26 days old on 5 December 2026, so the approximate publication date is 9 November 2026; exact upload date not verified.
- **Reach:** Viewlify's third-party ranking reported 687.5K views, recorded as last observed views across its 180-day tracking window; not verified against a visible TikTok count in this run. This is video reach, not creator followers.
- **Creator claim:** Not verified. TikTok pages were inaccessible to the research browser and the ranking did not expose a trustworthy description of this individual clip.
- **Evidence, hypothesis and unknowns:** This is discovery-only. The ranking associates the wider topic with AI/3D web design, but that cannot safely be attributed to this exact video. Relevance to distressed notice users is unproven, and animated/3D treatment could distract from deadlines. No implementation.

### YouTube: accessibility walkthrough

- **Direct video:** [Web Dev Simplified — “How to Handle Accessibility Like a Senior Dev”](https://www.youtube.com/watch?v=Y7nhXvJ7yH8)
- **Creator and date:** Web Dev Simplified; 18 February 2026. This is a 20-minute video, not a Short.
- **Reach:** YouTube search results surfaced 24,159 views and 1,200 likes during this research. NextCounts later recorded 24,921 views on 28 November 2026. These counts conflict; the creator page could not be opened, so record them as search/third-party observations rather than verified current reach. Channel subscribers are not included as video reach.
- **Creator claim:** The title frames the video as a senior-developer accessibility guide. The video itself was not independently reviewed in this run.
- **Evidence and relevance:** Official W3C and GOV.UK guidance below provides the basis for the form-error backlog item, independent of the video's popularity.
- **Unknowns and decision:** Specific advice inside the video is not verified here. No code copied from it.

A recent Carrie on Accessibility Short about text scaling appeared in a third-party library, but no direct video URL, exact publication date or view count could be verified; it was excluded from the ranked evidence.

## Official evidence used

- [W3C WCAG 2.2 — Error Identification, SC 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification/)
- [GOV.UK Design System — Error message](https://design-system.service.gov.uk/components/error-message/)
- [YouTube Data API revision history — public views vs engaged views](https://developers.google.com/youtube/data/revision_history). YouTube's 2026 guidance distinguishes public view starts/replays from engaged views; raw counts across years should not be compared as a stable measure of intent.
