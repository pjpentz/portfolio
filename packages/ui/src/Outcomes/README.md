# Outcomes: MBC's results after launch

The fifth MBC highlight, "Results after launch": a small bento of cards in the page's own type. It rises with the page like every highlight and otherwise holds still. There's no recording or Figma design for it. A first version was built from the confirmed claims on October 7, 2026, in a lab. On October 8 it became one card on the MBC page, and on October 9 Patrick found that card messy, so it became the bento.

## The layout

Four cards on the card color, 8px apart. The adoption card leads across two columns, with "4×" and its two bars. "Millions of users" and "87%" sit side by side under it, a size smaller. The quote fills the third column beside them, laid out like the Archive's quote cards, which Patrick liked: the words at the top and the source at the bottom. Phones stack the adoption card, then the two results side by side, then the quote. Patrick asked for the stats in a hierarchy on the left and the quote on the right, maybe as a bento.

## Patrick's directions

From the roadmap (W4) and the Phase 1 brief:

- Designed and built in code, not an old asset, and it doesn't have to be 4:3. The first brief asked for a thin strip.
- It shows the goal line and a bar running past it to four times, then millions of users (Patrick's word, October 9; the claim was "millions of clients"), then 87% satisfied, then one clinician quote.
- Confirmed claims only. Adoption reached 4x the goal, where adoption means a clinician scheduling recurring measures with at least one client. Millions of clients, nothing more exact. 87% extremely to moderately satisfied a month after launch. No industry benchmark, no clinician counts, no SimplePractice numbers.
- The quote must be real, from his 2024 portfolio's outcome section, without the person's name unless the source is already public with one.
- The MBC videos' motion: product-like morphs and holds of about half a second.
- No decorative icons, counts or extra labels. The numbers carry it.

**October 7, 2026: Patrick picked this version.** Phase 1 offered two. The other was a looping demo-engine scene where one card became each result in turn. It's deleted.

## Files

| File | What it does |
|---|---|
| `content/src/mbc-outcomes.ts` | The claims, the quote and its source, and the full survey wording for screen readers. The MBC page passes them in as props. |
| `Outcomes.tsx` | The bento, a portfolio component designed in code. It goes into Figma with the next phase's pass. |
| `outcomes.css` | Its layout |
| `content/src/projects.ts` | The highlight, as `figure: 'mbc-outcomes'`; `apps/site/app/project-page.tsx` renders it |

## Sources

| Source | Used for |
|---|---|
| `docs/context/projects/mbc/README.md` and the roadmap's W2 | The confirmed claims |
| Patrick's 2024 portfolio, Figma `jYnIIcVA2hqXJAOPrw5311`, node `3635:59523`, the outcome section | The survey and the quote |
| Node `3635:59522`, the satisfaction survey | 87.2% extremely to moderately satisfied: 25.3% extremely, 43% very and 18.9% moderately, from 158 responses |
| Node `3635:59509`, "Community Buzz", October 16, 2023 | The quote, from a clinician's post in SimplePractice's Facebook community. The asset blurs the name, so the card leaves it out. |

The quote: "The interface is also very intuitive and visually appealing. I love it. Makes my job much easier." It's the only one that praises the design itself. The others on that frame:

- "It looks like we can schedule any document to be repeatedly sent out, which opens up all kinds of use-case scenarios. I'm excited to play around with it!" (Facebook)
- "Easy to use, recurring assessments are helpful. Would love more measurement to be included. Keep it up" (survey)
- "This is a FANTASTIC feature. I would like to see more assessments available with this feature such as the PCL-5, y-BOCS for OCD. So far my clients love this new feature." (survey)

## Sequence

The page is prerendered with everything in place. The cards rise with the page's scroll reveal, like every highlight, and nothing in them moves on its own: the adoption bar sits at four times the goal from the start. On December 2, 2026, Patrick asked for the bar to stay but not animate.

Until then, a card below the fold held adoption's bar at the goal's length and ran it on to four times the first time it scrolled into view (October 13 to December 2). Before that, the goal bar filled, adoption ran past it, "4×" rose in as it settled, and the other cards followed a quarter second apart; Patrick found that too slow.

## Deliberate choices

- **One chart, two bars.** Only adoption gets a chart. The goal and adoption are two bars on one scale, labeled Goal and Adoption, so "4×" can be seen as well as read. The first version drew one bar with a small goal tick, which read as a progress bar, and a try with four equal blocks didn't say which one was the goal.
- **Ink, not accent.** Adoption is the text color and the goal the muted text color, in both themes. The MBC videos keep color for the product's own UI.
- **Labels sit under their number** and balance their lines, so a long label such as "satisfied in a survey a month after launch" stays tidy at every width. The quote hangs its opening mark.
- **One quote.** Patrick offered a second from the survey. The bento reads cleaner with one, and the Facebook post is still the only one that praises the design itself.
- **"Satisfied."** The survey's answers were "extremely", "very" and "moderately satisfied". Patrick asked on October 8 not to say "extremely", so the card says "satisfied in a survey a month after launch", and screen readers hear "87% of clinicians surveyed a month after launch said they were satisfied".
- **The copy lives in `content/`,** apart from the component that shows it, so the page and the bento can't disagree.
