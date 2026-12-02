# Design system implementation

Implemented and checked October 2, 2026, against the live Figma file and the [audit](design-system-audit.md). Every component on the Components page now exists in `packages/ui`, and the site renders Home and the four project pages from them. [Where code differs from Figma](#where-code-differs-from-figma) lists the deliberate differences.

## Where to start

Read [Foundations](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=11-4), choose a component on [Components](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=11-5), and duplicate a [Template](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=11-6). [Pages](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=38-5128) contains the actual portfolio designs. The [usage playground](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=128-312) shows customized instances, narrow layouts, inherited modes and visible focus.

## Component changes

| Component | Contract |
|---|---|
| Button | One family with Appearance Ghost/Outline, Size Compact/Regular and four interaction previews. Label, Icon and Show icon work in all sixteen variants. Existing pages retain Ghost/Compact at 28px and Outline/Regular at 36px. OutlineButton's disconnected Focus properties were repaired before migration. |
| IconButton | Remains separate. The owning button or link needs an accessible name independently of Tooltip. Its visible 28px shape can sit inside a larger touch hit area. |
| ProjectCard | The same private Affordance frame exists in Default, Hover and Focus, controlled by the card's Label, Icon and Show icon. The card owns one project link and its focus ring. Keep Video off inside that link; thumbnail playback is decorative. Interactive playback belongs in standalone MediaFrame. ViewButton was retired after its instances were replaced and checked. |
| ExperienceRow | Expanded True/False is independent of Default/Hover/Focus at Desktop and Mobile. The heading trigger owns focus; details remain outside it. The chevron is now private _ExperienceIndicator, with no independent action or focus variants. Long roles and details wrap. The row's 12px vertical padding is an internal compact-control treatment. |
| PlayerControls | Playback Playing/Paused is independent of Visibility Resting/Visible/Focus. Paused retains a visible resume control and replaces remaining time with Paused. The customized Time value returns on playback. Focus belongs to the toggle. |
| DisplayControls and HomeHero | Expose the Theme, Typeface and provisional third control through their nested instances. Pressed previews momentary interaction, not a selected setting. Theme toggles Light/Dark; Typeface cycles the three modes. The third control's purpose remains open. |
| About | Exposes three bio text properties, with existing heading and link controls. Replace the Portrait image fill while retaining the layer, crop and adjustment overrides. |
| ProjectNavigationLink | Renamed from PaginationLink. Previous label and Next label support All work and other routine edits without deep selection. Direction still controls alignment. ProjectPagination remains the composition. |
| Breadcrumbs | Adds a Focus preview on the parent link. The current page and separator do not receive focus. |
| MediaFrame | Ratio is now 4:3 or 8:3. Slot is an ordinary frame. Replace its image fill, turn Show placeholder off, and retain the layer name when switching ratios. Player settings are exposed. Coded demo cards stay 4:3; 8:3 remains available for stills and ordinary video references. |

No instances were detached. Before retiring OutlineButton, the migration checked labels, swapped icons and visibility on 14 actual-page instances and 24 template instances, as well as the component masters. Custom links such as Get Extension, Get Plugin, Play prototype and View on GitHub remain intact.

## Foundations and organization

The four pages now appear in the order Foundations, Components, Templates, Pages. Foundations has a Start here frame. Components groups Icons, Controls, Navigation, Content and media, Site patterns and Internal documentation, with shared, Home and Project patterns separated on the canvas. Public names retain the repository's naming convention. The public inventory has 22 UI components or families and 16 icons.

The pass bound outlined-button padding to space/8 and space/16, carried those bindings into Button, and bound its outline stroke weights. ExperienceRow separators now use stroke/default. The revised component pass found no unbound positive padding or gaps. Radii and ordinary stroke weights are bound; explicit focus-preview layers retain the existing focus/ring effect's fixed 2px ring and 2px gap. color/border/invisible now has STROKE_COLOR scope. The existing semantic color structure, values, type scale and modes remain unchanged.

Documentation now identifies Source Serif 4, sixteen icons, Layout mode and the actual Functional typeface on all finished project pages. Light and Dark actual-page names are distinct. Icon/figma's vector is named Shape, matching the swap convention. Proposed React examples and planned site features are labeled as such.

Color guidance distinguishes unsafe pairings from observed designs. Muted text gives 4.59:1 on a Light card and 6.23:1 on a Dark card, but only 4.11:1 and 3.99:1 on pressed surfaces. Primary and secondary remain safe normal-text choices on those surfaces. Subtle is decorative. Faint borders cannot carry a required state cue alone. These restrictions follow [text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

Component descriptions cover keyboard activation, focus ownership, independent accessible names, touch access and reduced motion. A 44px standalone touch hit area is a comfort target; visible dimensions alone do not establish a failure under the [minimum target-size criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). ExperienceRow's planned trigger follows the [disclosure keyboard contract](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/).

## Verification

| Check | Result |
|---|---|
| Customized Button across appearance, size, state and icon visibility | 32 cases passed. |
| Customized ExperienceRow across breakpoint, expansion and interaction | 12 cases passed. Expanded Focus works in both structures. |
| PlayerControls playback and visibility, including restored custom Time | 6 cases passed. |
| ProjectCard custom label, swapped icon and hidden icon | 6 cases passed. |
| Supplied image and hidden placeholder through repeated ratio changes | 4 cases passed. |
| Icon Shape color override through Download, External and Figma swaps | 3 cases passed. |
| Custom All work navigation label | Passed. |
| Mode inheritance and nested controls | Dark/Editorial playground headings resolve to Source Serif 4; controls and content inherit their parent settings. HomeHero exposes all three controls. |
| Existing designs | All 10 actual frames and 16 template page frames retain their visible text, image fills, geometry and mode assignments. All 1,400 instances on Pages and Templates remain connected. |
| Width checks | Home and Project duplicates at 320, 639, 640, 1023 and 1024px had no visible node bounds outside the page horizontally. 4:3 and 8:3 media retained their ratios. Temporary duplicates were removed after review. |
| Screenshots | Reviewed the playground at normal scale, component documentation, Foundations, actual Dark Home and Light Saywave, Tablet and Mobile Home, and 320px Home and Project. Focus rings, long copy and supplied media are visible. |
| Tokens and repository | The live export matches the existing snapshot: 95 variables, 12 text styles and 3 effect styles. Scope changes are Figma metadata and are not part of the exporter. No token values changed, so regeneration was unnecessary. pnpm typecheck passed. Existing uncommitted token changes were preserved. |

These checks establish Figma structure and appearance. They do not test browser keyboard handling, accessible names, screen-reader output, CSS wrapping, touch behavior or reduced motion.

## Before and during coding

No remaining Figma contract blocks the first component slice. Build Button, IconButton, DisplayControl and one composition, then check them in the browser before extending the library.

Keep the architecture's open decisions open, including the third display control, display-choice persistence, effects, route motion and hosting. The Figma play icon remains provisional. The quiet ProjectCard resting treatment is preserved; a new visible title or hover treatment needs a concrete benefit before changing the actual page designs.

Check 12px labels at actual phone size and test lead's balanced wrapping with longer company names and experience details. Preserve the present visual scale until browser evidence calls for a change. Keyboard, focus clipping, hit areas, accessible names and reduced-motion behavior need implementation tests. The demo engine's one-card 4:3 contract remains unchanged.

## Where code differs from Figma

Deliberate differences found while building. Each needs Patrick's call; reverting one is a small change.

| Component | Figma | Code | Why |
|---|---|---|---|
| DisplayControls | Three controls, the third with a play icon | Theme and Music (`MusicControl`, designed in code and not in Figma yet) | The site has one typeface since October 21, 2026, so the Typeface control left; Figma's Typeface collection keeps its other modes as an archive, which the token sync leaves out. |
| DisplayControls | No tooltips | Tooltips on mouse hover and keyboard focus | The sun and the note don't say what they change. The tooltip uses the same Tooltip as IconButton. |
| SiteHeader | The wordmark is text | The wordmark links home | Visitors expect it, and project pages need a way back besides the breadcrumb. |
| SiteHeader | `color/text/muted` describes "the pentz half of the wordmark" | The whole wordmark uses `color/text/primary`, as every page design does | Update the token description in Figma, or mute "pentz" in the designs. |
| SiteHeader | LinkedIn button | Opens in a new tab and tells screen readers so | The portfolio stays open behind it. |
| SiteHeader | Resume button | Links to the `/resume` page | |
| SiteFooter | Three IconButtons | GitHub links to Patrick's profile until the portfolio repo is public; Design system is left out until the viewer's public status is decided | A link that goes nowhere is worse than a missing one. |
| ExperienceRow | Chevrons visible at rest | On hover-capable screens they appear together when the pointer enters the list; focus and an open row show them; touch always shows them | The behavior in experience. |
| ExperienceRow | The Desktop, collapsed, Focus variant sets the role in 16px | The role is `body/lg` in every state | The other eleven variants use `body/lg`. |
| ProjectCard | `color/border/invisible` says hover and focus swap it for a visible border | The border stays invisible in every state, as the variants draw it | Update the description, or draw the hover border. |
| Home | Experience details and most dates are placeholder text | Same placeholders, marked in `content/src/home.ts` | They need Patrick's real outcomes and dates. |
| About | Portrait image fill with grayscale and exposure adjustments, Patrick's earlier photo | His family photo since November 30, 2026: his light and dark edits from Frames 3 and 4 on the Templates page, each a 3x JPEG with the adjustments and crop included | CSS can't reproduce Figma's image adjustments. Re-export if the photo or an edit changes. The About components in Figma still show the earlier photo. |
| ProjectPagination | Pages disagree: GummyGrab shows only Previous, the redesign's Next points at itself | Previous and next follow the home page order; the first and last pages link to Home as All work | The rule in experience. |
| ProjectIntro | Get Extension, Get Plugin, View landing page and Play prototype buttons | GummyGrab's two link to its store pages, and MBC's reads "View feature page" and links to SimplePractice's page. Play prototype and Saywave's links stay out until they have an address. Every link stretches to show the external-link icon on hover and focus | A link that goes nowhere is worse than a missing one. The redesign has no prototype according to experience. Sentence case and a plain label follow the copy guide. |
| ProjectIntro | Saywave and MBC label the year Scope | Kept as Figma has it | Probably meant to read Year. |
| PlayerControls | Resting shows the time; Visible adds the toggle at a separate width | Hidden at rest. Demo hover or keyboard focus shows the pause icon and the time left together. The whole pill is the button | Patrick, October 13, 2026: a moving card already says it's a video, and the pause button belongs to the pill, not the card. November 30, 2026: the pause icon shows with the time, not only with the pointer on the pill, so the way to stop a video is in sight at once. |
