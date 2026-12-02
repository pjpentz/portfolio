# Design system audit

Reviewed October 2, 2026. Recommendations only. No Figma designs, components, tokens, or application code were changed for this audit.

The follow-up [implementation record](design-system-implementation.md) lists the changes and verification completed later on October 2. This audit preserves the original findings.

## Assessment

The foundations are in better shape than the component contracts. Keep the gray palette, semantic color roles, text styles, and independent Color, Typeface, and Layout modes. The strongest next step is to make a few components easier to configure and harder to misuse before their current structure becomes code.

My recommendation is to consolidate `Button` and `OutlineButton` into one button family, keep `IconButton` separate, and retain the purpose-specific compositions that have different behavior. `DisplayControl`, `ProjectCard`, and `ExperienceRow` earn their own names. The View pill and experience chevron need a clearer relationship to their parent controls.

For a senior product design portfolio, I would judge this system by whether another designer can find a component, change its content, understand its behavior, and use it at a different width without repairing it. A small library that does those things convincingly is enough. The present file has the visual restraint to support that story, but a few broken property connections and misleading labels weaken the evidence.

## What I reviewed

- The live [Foundations](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=11-4) and [Components](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=11-5) pages, including variable values, scopes, descriptions, text styles, component properties, variant connections, and default master sizing.
- All ten top-level frames on Pages and the sixteen Home/Project frames on [Templates](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=11-6). I inspected mode assignments and breakpoint selections, and visually reviewed the actual dark Home, actual light Saywave page, mobile Home template, Actions section, Project sections, and Color/Typography documentation.
- The repo's architecture, [studio guide](studio-and-design-system.md), site intent and experience documents, token snapshot, export script, generator, and font setup.

The library currently has 95 variables across four collections, twelve text styles, three effect styles, sixteen icons, and twenty-five public UI components or component families. Fourteen families use variant sets. `_DocHeader` is a separate documentation component.

The live variable values matched the repo snapshot after the exporter's rounding. That comparison does not validate component behavior. This was a read-only audit: I did not change instance content or resize frames to test them, and I did not test a finished portfolio in a browser. Structural findings below are verified; proposed usability changes still need a short hands-on check.

## What is worth keeping

- Semantic color names and aliases. `color/text/primary`, `color/surface/card`, and the other roles express use rather than a particular gray. The gray variables have empty scopes, which keeps them out of property pickers.
- Separate theme, typeface, and layout modes. A Dark variant of every component would duplicate work the variables already handle.
- The twelve-style type system. Body and labels stay readable while display and headings change character. There is no reason to add a large typography catalog.
- Auto layout and text styles. All twenty-five default UI masters inspected use auto layout. Their text layers use local text styles, and the audit found no unbound solid fills in those default master subtrees. This is meaningful consistency, though it does not cover every property in every variant.
- Real compositions. `ProjectIntro`, `ProjectHero`, `Highlight`, and `StorySection` already describe how the site is assembled. Several compositions expose useful nested instances, including the intro's metadata and links.
- Component descriptions and responsive templates. These exist already. Improve their accuracy and configuration controls instead of starting another documentation system.

## Recommendations in order

| Priority | Recommendation | Why it belongs here |
|---|---|---|
| Before coding | Repair disconnected properties in `OutlineButton` and `ProjectCard` | These are concrete inconsistencies in how instances are configured. |
| Before coding | Settle the button family and which child elements are interactive | The repo intends to copy Figma component names into code. |
| Before coding | Separate persistent state from interaction state | An expanded row must still be able to show keyboard focus. |
| Before coding | Document control behavior, accessible names, and focus ownership | Visual states alone leave important implementation decisions implicit. |
| Before coding | Bind the remaining known literal component padding | The library currently promises stronger token coverage than it delivers. |
| Before presenting | Correct frame names, stale documentation, and implementation claims | Reviewers need to know which examples and capabilities are current. |
| Then | Improve component grouping and add a compact usage playground | This makes the system easier to learn without expanding its scope. |

## Components

### Repair the property connections first

Two findings deserve attention before any naming cleanup.

| Component | Verified issue | Recommendation |
|---|---|---|
| [OutlineButton Focus](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=69-3002) | Its Label, Icon, and Show icon properties have no references in the Focus variant. The other three variants connect them. | Reconnect the same properties in every applicable variant. Check a custom label, swapped icon, and hidden icon through all states. |
| [ProjectCard](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=18-419) | Default has an older hidden `Affordance` frame connected to the card's Label and Icon properties. Hover and Focus use `ViewButton` instances with their own properties; the card-level properties are disconnected there. | Use the same nested affordance structure in all states and one clear route for editing its content. Keep visibility and appearance as the differences. |

These structures make preservation of custom content across state changes unreliable. I did not mutate an instance to establish the exact resulting behavior.

The broader rule is simple: properties advertised at the component level should control the same content in every state where that content exists. `DisplayControl` legitimately omits Label in its icon-only variants and Icon in its text-only variants. Those omissions are intentional, unlike the two cases above.

### Use one button family, with a few purposeful compositions

`Button` and `OutlineButton` share a label, optional leading icon, radius, interaction colors, and focus treatment. Their differences are appearance and padding. Today they have separate names and different configuration controls: `Button` describes an optional icon but has no Show icon property.

I would make one `Button` family with `Appearance = Ghost | Outline` and `Size = Compact | Regular`, using the existing 28px and 36px treatments as the starting point. Give both appearances the same Label, Icon, and Show icon controls. Only document the combinations the portfolio uses; there is no need to manufacture a full product library.

| Current component | Recommended role |
|---|---|
| `Button`, `OutlineButton` | One root `Button` family with consistent properties. |
| `IconButton` | Keep as a root component. Icon-only controls have their own naming and tooltip requirements. |
| `DisplayControl` | Keep as a named composition. Its fixed 64 × 40 shape, content options, and display-setting behavior justify it. Share interaction treatment in code where practical. |
| `DisplayControls` | Keep as the display-settings pattern. Expose its three nested controls so users can configure them without deep selection. |
| `ViewButton` | Treat as the visual affordance inside `ProjectCard` when the whole card is the link. It should not introduce a second focus stop for the same destination. Consider a private name that reflects this role. |
| `ChevronButton` | Inside `ExperienceRow`, treat the chevron as an indicator belonging to the row's disclosure trigger. Keep a standalone button only if there is a real independent use. |
| `Breadcrumbs` | Keep as navigation. It is not another button appearance. |
| `PaginationLink` | Keep the project-navigation composition. Consider `ProjectNavigationLink` as a clearer name because it does not paginate a numbered list. |

Appearance and HTML behavior are separate decisions. Resume, LinkedIn, GitHub, and project navigation should use link semantics; theme changes and playback commands should use button semantics. They can share appearance without requiring duplicate visual components. W3C distinguishes the behaviors and accessible roles in its [button guidance](https://www.w3.org/WAI/ARIA/apg/patterns/button/).

Avoid creating a universal component with every possible button, link, disclosure, and media behavior. The two root action components plus a few named compositions are enough.

### Separate persistent state from hover and focus

[ExperienceRow](https://www.figma.com/design/iipnETDrCJcyuCbHCO3yN9/My-design-portfolio?node-id=47-346) currently has `State = Default | Hover | Expanded | Focus`. That makes Expanded and Focus mutually exclusive in the documented variants.

Give it an independent Expanded property and an interaction state. Show at least collapsed/default, collapsed/focus, expanded/default, and expanded/focus examples. Add other combinations when they communicate a real visual difference. The coded disclosure should retain its expanded state while the trigger has focus, following the [W3C accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/).

`PlayerControls` has the same modeling problem in a different form. Resting and Hover describe visibility or interaction; Paused describes playback. Separate playback status from control visibility. Decide whether Paused intentionally replaces the remaining-time label, as it does today, and document that decision rather than treating the missing Time property connection as a repair by itself.

`DisplayControl` documents a momentary Pressed state, but that does not describe the selected theme or typeface. Define whether each control cycles a value, opens choices, or acts as a two-state toggle. The third control is still an open decision in the repo; mark its current playback example as provisional.

Focus must be visible on every interactive family. `Breadcrumbs` only has Default and Hover examples, and `PlayerControls` has no explicit focus example. Add the missing examples or document a shared focus treatment unambiguously. Disabled and loading states are only needed for actions that can actually be unavailable or asynchronous.

### Make editing an instance less dependent on its layer tree

The file already exposes nested controls in `ProjectIntro`, `ProjectHero`, `SiteHeader`, `About`, `Highlight`, and `ProjectPagination`. Keep that approach. Figma supports [exposing nested instances and defining editable properties](https://help.figma.com/hc/en-us/articles/5579474826519-Explore-component-properties).

The remaining useful changes are narrow:

- Expose the Theme, Typeface, and third control in `DisplayControls`, and make those settings discoverable when selecting `HomeHero`.
- `About` exposes its heading and links, but its three bio lines have no text properties. Add those controls if this is meant to be a reusable pattern. Document how to replace the portrait.
- `PaginationLink` explicitly tells users to deep-edit a fixed direction label for "All work." Give that supported case a label property or a deliberate navigation option.
- `MediaFrame`'s `Slot` is an ordinary frame, not a native Figma slot property. State how to replace a still image, where coded demo content belongs, and how content survives ratio changes. Consider a native slot only if users need to insert or rearrange nested content.
- `Ratio = Wide` is ambiguous. The master is 896 × 336, or 8:3. Use a numeric ratio or explain the exact contract. Preserve the engine's 4:3 demo-card rule unless that rule is deliberately revised.

Figma properties and coded props do not need a mechanical one-to-one mapping. Hover is a useful Figma preview state; it should normally come from interaction in the browser. Likewise, an accessible name can be part of the component's usage contract without becoming visible text in the design.

## Foundations

### Close the known token-binding gaps

All four `OutlineButton` variants have literal 8px vertical and 16px horizontal padding rather than bindings to `space/8` and `space/16`. The numbers are on the scale, but token changes will not update them. This directly contradicts the Foundations rule that spacing comes from variables.

Bind those properties before building the button family. Do a short pass over the revised components for padding, gaps, radii, and strokes. Do not infer complete coverage from a color audit alone.

There are two smaller policy details to clarify:

- `ExperienceRow` uses `space/12` for outer row padding, while the written rule allows 12 only inside small components. Decide whether a compact row control is an intended exception, then make the rule explicit.
- `color/border/invisible` has `ALL_SCOPES`; the other border tokens have stroke scopes. Restrict this one to its intended use so it does not appear in unrelated pickers.

Keep the current two-layer color structure. A third layer of button-specific tokens would add maintenance without solving these problems.

### Document safe color pairings

The existing text contrast documentation is mostly sound. The limitation is that it reports contrast against the page background, while components can sit on card and pressed backgrounds.

I calculated these ratios from the live opaque token values, with aliases resolved. Rounded numbers below are for reading, not threshold evaluation.

| Pairing | Light | Dark | Implication |
|---|---|---|---|
| Muted text on page | 5.14:1 | 7.89:1 | Suitable for normal-sized text. |
| Muted text on card/hover surface | 4.59:1 | 6.23:1 | Meets 4.5:1, with little spare contrast in Light. |
| Muted text on pressed surface | 4.11:1 | 3.99:1 | Do not use for normal-sized active control text. This is a pairing restriction, not a verified current instance failure. |
| Strong border against page | 1.45:1 | 3.59:1 | "Strong" describes hierarchy, not an accessibility guarantee. |
| Strong border against card | 1.29:1 | 2.84:1 | Cannot carry a required non-text cue by itself. |
| Focus ring against page | 18.44:1 | 15.73:1 | Keep this treatment. |

Normal text generally needs 4.5:1 under [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Required control or state cues generally need 3:1 against adjacent colors. A faint decorative border is allowed when readable text or a sufficiently contrasting icon identifies the control. The [non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) makes that distinction.

Add a short allowed-pairings table to Color. Keep `color/text/subtle` restricted to decoration. If a selected control needs its outline to communicate selection, give that state a suitable token instead of darkening every divider in the file.

### Keep the type system, and test its actual use

Do not replace the type scale simply to make it look more conventional. Its roles are compact and understandable.

Two refinements deserve consideration. `lead` also styles company names and expanded experience copy, which gives those uses CSS balanced wrapping. Reserve balancing for short introductory text, or document that broader use as intentional. Assess the 12px navigation labels, dates, and tooltips at actual browser size on a phone before deciding whether the compact treatment should be universal.

Keep visual text styles separate from document heading levels. A highlight title using `body/xl` can still be a semantic heading in code. Add that distinction to the type documentation.

## Behavior that needs a short written contract

Use the component descriptions to answer these questions before implementation:

| Pattern | Contract to establish |
|---|---|
| `ProjectCard` | One link, its project-specific accessible name, focus on the card, and what identifies the project without hover. Consider a visible project title if the image alone is unclear. |
| `ExperienceRow` | One disclosure trigger for the row heading, its expanded state, focus on that trigger, and a decorative chevron. Avoid placing a separate button inside the trigger. |
| `DisplayControl` | Current value, accessible action name, activation behavior, and how its result is apparent on touch. |
| `PlayerControls` | A keyboard/touch route to reveal and use playback controls, focused and paused appearances, optional sound, and the reduced-motion still/manual-playback behavior already specified in the repo. |
| `IconButton` and `Tooltip` | The button/link owns an accessible name independently of the tooltip. Keep the documented focus, Escape, and touch behavior. |

Show visible dimensions and intended hit areas. `Button` and `IconButton` are 28px high; `ChevronButton` is a 24px circle. Those measurements alone do not establish an accessibility failure or a comfortable touch target. WCAG's [target-size criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) has a 24 × 24 CSS-pixel requirement and spacing exceptions. I would aim for a more forgiving 44px touch area for small standalone controls, which can extend beyond their visible shape. The experience row can provide a much larger trigger already.

The planned hover effects can wait for working prototypes. Document reduced-motion and touch behavior beside each effect when it is designed. There is no need to make a complete motion library in Figma now.

## Organization and presentation

### Clarify the hierarchy without adding files

Keep the four existing pages. Put Foundations, Components, and Templates before the finished Pages examples, with a small "Start here" frame explaining the route through them. The current first page contains actual designs, which is useful for visual review but does not explain how to use the library.

On Components, replace the current mixture of Actions, Home sections, and Project sections with a few clearer sections:

| Section | Contents |
|---|---|
| Icons | The existing `Icon/*` components. |
| Controls | `Button`, `IconButton`, `DisplayControl`, `Tooltip`. |
| Navigation | `Breadcrumbs`, the project-navigation link. |
| Content and media | `SectionHeading`, `MetadataItem`, `MediaFrame`, `PlayerControls`. |
| Site patterns | Header, footer, display-controls row, HomeHero, About, ExperienceRow, ProjectCard, ProjectIntro, ProjectHero, Highlight, StorySection, ProjectPagination. Group Home and Project examples within this section. |
| Internal and documentation | `_DocHeader` and any private card/disclosure affordances. |

`SiteHeader` and `SiteFooter` currently live under Home sections even though every project page uses them. Moving their documentation makes that reuse clearer. Keep component names short and compatible with the planned code names; use sections for grouping. Figma's [organization guidance](https://help.figma.com/hc/en-us/articles/360038663994-Name-and-organize-components) supports deliberate naming and grouping for discovery.

Do not componentize every wrapper. `SelectWork`, `Experience`, `Highlights`, and `Story` can remain template layout frames until they need a reusable contract. There is no benefit in adding a generic Grid, Stack, Divider, or Card just to fill out a catalog.

### Correct the evidence that is currently misleading

- All eight actual project frames named `... / Editorial` use the Functional Typeface mode. Rename them or set the intended mode when revising the file. Do not change the typography based on the name alone.
- Actual Light and Dark frames have identical names. Add theme labels or enclosing sections so reviewers can identify them without inspecting variables.
- Templates' typeface note still names Instrument Serif. The live Editorial family and coded font are Source Serif 4.
- Foundations says fifteen icons; there are sixteen. `Icon/figma` also has a vector named `Path / 01`, while the documented swap-preservation convention says every icon uses `Shape`. Normalize that layer or verify and document the exception.
- Foundations says layout changes through the "Breakpoint mode," but the collection is called Layout. Some compositions separately have a Breakpoint variant. Document both controls: the mode changes values, while the variant changes structure. Current templates set both correctly, including Desktop structures at Tablet for About and ExperienceRow.
- The overview describes the site's inspect mode as an existing consumer, and component doc headers label proposed examples simply "React." The repo still plans the site, UI package, registry, and inspect mode. Use an implementation status such as "Figma ready / Code planned" and label proposed React examples accordingly.

These are small corrections with a large effect on trust. Documentation should describe what the file and repo do today.

### Prove usability with a small playground

Add a compact group of instances beside the component documentation. A useful set would show a long button label, an icon-free button, a customized button in Focus, an expanded focused experience row, and a media card at a narrow width. Include one Dark example and one alternative-typeface example.

After the recommended repairs, ask someone to configure those instances and duplicate a Project template without detaching components. Check 320px, the 640px and 1024px breakpoint boundaries, and longer real project content. The current 390px, 768px, and 1440px examples are good baselines; they do not prove intermediate-width behavior.

## A reasonable stopping point

I would start coding once the property connections work, the two button families have a settled contract, expanded/focused states are representable, known token gaps are closed, and control semantics are documented. Clean up the misleading frame names and documentation before presenting the file to hiring teams.

Then build a small slice containing Button, IconButton, DisplayControl, and one composition, and check it against Figma. Add the planned component metadata and Code Connect as real implementations arrive.

Skip enterprise governance, multiple library files, speculative form controls, a full generic accordion, and a token for every component property. The convincing portfolio claim is specific: this small system supports these pages, uses these shared components, and has been checked through these real editing and implementation tasks.
