# Story 1 — Goa Everyday Market Fieldwork Sheet

Working brief: [goa-everyday-market.md](../stories/goa-everyday-market.md) · Reporting label: **`ON THE GROUND`**

> **Privacy rule:** Keep personal contact details, signed consent forms, and raw media **outside** public Git (private folder only). Record only anonymised status/notes here.

## 1. Visit Log

- **Market name & town:** *(TBD after selection)*
- **Visit date & time window:** *(YYYY-MM-DD, HH:MM–HH:MM IST)*
- **Official market days / hours verified from:** *(municipality notice / signboard / official source)*
- **Weather / seasonal context:** *(e.g. peak winter / harvest / monsoon)*

## 2. Five Observations (Separate Fact from Interpretation)

1. Opening routine / arrival time:
2. Seasonal produce / goods dominating stalls:
3. Buyers vs. sellers (locals, regulars, visitors):
4. Layout / surrounding street details:
5. One unexpected everyday detail worth verifying:

## 3. Interview Targets (Informed Consent Mandatory)

| Role | Consent Recorded? (Private Folder) | Key Quote / Fact Checked | Date |
|---|---|---|---|
| Vendor 1 (produce / local staple) | [ ] Yes | | |
| Vendor 2 (prepared food / craft / spice) | [ ] Yes | | |
| Regular shopper or local resident | [ ] Yes | | |

### Suggested Interview Questions

1. How long have you worked/shopped at this market, and how has it changed over the last 5–10 years?
2. Which items here are strictly seasonal or sourced locally right now?
3. What do most visitors miss or misunderstand about how this market works?
4. When is the busiest hour vs. the quietest hour, and what drives that rhythm?
5. Is there one detail about this market you think deserves to be documented properly?

## 4. Time-Sensitive Facts to Verify Before Publishing

- [ ] Market days & opening hours
- [ ] Entry/parking/bus access notes
- [ ] Typical price ranges (in `INR` with date checked)
- [ ] Any municipal or community rule affecting filming/photography

## 5. Media Rights & Shot List (No Identifiable Faces Without Permission)

- [ ] Wide establishing shot of the street / market entrance
- [ ] Hands preparing/weighing goods (no face if no consent)
- [ ] Seasonal produce / colour / texture close-ups (6–8 stills for carousel)
- [ ] Natural ambient audio clips (10–20s each)
- [ ] 3–5 vertical smartphone clips (9:16, steady, 5–10s each) for Reel / Short
- [ ] Rights & consent status logged in private folder

## 6. Post-Visit Workflow

1. Back up raw footage in **two locations**.
2. Draft the 900–1,200 word feature in `content/stories/goa-everyday-market.md` (`status: draft`).
3. Run `python scripts/audit_content.py --content content/stories`.
4. Optional: run `python scripts/ai_review.py content/stories/goa-everyday-market.md` (local Ollama).
5. Fact-check every date, price, quote, and name manually.
6. Flip `status: approved` only after human review, then run `build_social_pack.py` and `schedule_buffer.py` (dry run first!).
