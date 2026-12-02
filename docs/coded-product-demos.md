# Coded product demos

The demos on the case study pages aren't screen recordings. Each one is a React recreation of the product's UI, played by `packages/demo-engine`. A timeline moves a scripted cursor through clicks and typing, and a camera frames the shots. Every frame comes from the time alone, so a demo stays sharp at any size, follows the site's light and dark themes, and can pause on any frame.

Some scenes recreate a screen recording of the real product, matched for order and timing. Others are directed from the product's source or from Figma, where there's no recording.

How to build one is in the skill at `.claude/skills/coded-product-demo/`:

- `SKILL.md`: modes (recreate, re-direct, direct), workflow and Patrick's standing decisions
- `references/from-recording.md`: FocuSee import, frame sheets, calibration, click spots
- `references/directing-motion.md`: storyboards, cursor and camera defaults when there is no recording
- `references/scene-anatomy.md`: files, timeline API, World rules, shots, styles, assets
- `references/review-checklist.md`: studio checks before handoff

`scenes/gummygrab-capture` is the reference scene.
