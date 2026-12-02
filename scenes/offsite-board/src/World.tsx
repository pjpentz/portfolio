import { cx, target, useDemo } from '@portfolio/demo-engine/react';
import { COVER, DISLIKED, GROUP, INTRO, LIKED, MOMENT, PLAN, PROMPT, ROUND_1, ROUND_2, STORY, TAKEAWAYS } from './data.ts';
import { ABOUT, BAND_1, BAND_2, BLEED, COVER_OFF, FEEDBACK, GRAB, MOMENT_STICKY, PROMPT_CARD, REST, SECTION, STICKY, STORY_CARD, TAKE, WORLD, script } from './script.ts';
import { coverAt, coverOpacity } from './state.ts';

const at = (r: { x: number; y: number; width: number; height: number }) => ({ left: r.x, top: r.y, width: r.width, height: r.height });

/** The workshop board in FigJam: one group's afternoon, then every group's takeaways. */
export function World() {
  const { t, cursor, cursorAt } = useDemo();
  const grab = cursorAt(script.time('drag'));
  const cover = coverAt(t, cursor, grab);
  return (
    <div className="ob-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <div className="ob-canvas" style={{ inset: -BLEED }} />
      <span {...target('rest')} className="ob-spot" style={{ left: REST.x - 4, top: REST.y - 4 }} />
      <span
        {...target('coverDrop')} className="ob-spot"
        style={{ left: STORY_CARD.x + GRAB.x * STORY_CARD.width + COVER_OFF.x - 4, top: STORY_CARD.y + GRAB.y * STORY_CARD.height + COVER_OFF.y - 4 }}
      />

      <section className="ob-section ob-paper" style={at(ABOUT)}>
        <h2 className="ob-section-title">About this workshop</h2>
        <div className="ob-card ob-sky-card ob-intro">
          <b>👋 {INTRO.title}</b>
          {INTRO.lines.map(line => <span key={line}>{line}</span>)}
        </div>
        <div className="ob-plan">
          <span className="ob-plan-title">🗺️ The plan</span>
          {PLAN.map(step => (
            <div key={step.time} className="ob-plan-row"><time>{step.time}</time><span className={`ob-plan-step ob-k-${step.color}`}>{step.what}</span></div>
          ))}
        </div>
      </section>

      <section className="ob-section ob-coral-sec" style={at(SECTION)}>
        <h2 className="ob-section-title">{GROUP.title}: {GROUP.people}</h2>
        <p className="ob-section-sub">Your practice: <b>{GROUP.practice}</b> ({GROUP.city})</p>

        <div className="ob-band ob-coral-band" style={{ top: BAND_1.y - SECTION.y }}>{ROUND_1.time} · {ROUND_1.title} ({ROUND_1.length})</div>
        <div className="ob-task" style={{ top: BAND_1.y - SECTION.y + 52 }}><b>Your task:</b> {ROUND_1.task}</div>

        <div className="ob-card ob-green" style={{ ...at(PROMPT_CARD), left: PROMPT_CARD.x - SECTION.x, top: PROMPT_CARD.y - SECTION.y }}>
          <span className="ob-card-label">Start by pasting this prompt:</span>
          <b>“{PROMPT}”</b>
        </div>

        <i className="ob-stk ob-moment" style={{ ...at(MOMENT_STICKY), left: MOMENT_STICKY.x - SECTION.x, top: MOMENT_STICKY.y - SECTION.y }}>{MOMENT}</i>

        <div className="ob-card ob-white" style={{ ...at(FEEDBACK), left: FEEDBACK.x - SECTION.x, top: FEEDBACK.y - SECTION.y }}>
          <span className="ob-card-title">Feedback card</span>
          <div className="ob-question">👍 What did you like?</div>
          <p className="ob-note">{LIKED}</p>
          <div className="ob-question">😬 What didn’t you like?</div>
          <p className="ob-note">{DISLIKED}</p>
        </div>

        <div className="ob-card ob-story" style={{ ...at(STORY_CARD), left: STORY_CARD.x - SECTION.x, top: STORY_CARD.y - SECTION.y }}>
          <span className="ob-card-title">🎬 {STORY.title}</span>
          <b className="ob-quote">{STORY.quote}</b>
          <p className="ob-answer">{STORY.answer}</p>
        </div>

        <div className="ob-band ob-coral-band" style={{ top: BAND_2.y - SECTION.y }}>{ROUND_2.time} · {ROUND_2.title} ({ROUND_2.length})</div>
        <div className="ob-card ob-sun" style={{ left: 24, top: BAND_2.y - SECTION.y + 60, width: 330 }}>
          <b>Make it better</b>
          <span>{ROUND_2.task}</span>
        </div>
      </section>

      {/* The cover sits on the canvas over the story until it's dragged off. */}
      <div
        {...target('cover')}
        className={cx('ob-cover', cover.dragging && 'ob-dragging')}
        style={{ ...at(STORY_CARD), opacity: coverOpacity(t), transform: `translate(${cover.offset.x.toFixed(2)}px, ${cover.offset.y.toFixed(2)}px)` }}
      >
        <span>🙈 {COVER.title}</span>
        <b>{COVER.body}</b>
      </div>

      <section className="ob-section ob-sky" style={at(TAKE)}>
        <h2 className="ob-section-title">Takeaways</h2>
        <p className="ob-section-sub">Everyone, before you go: what will you take with you?</p>
        {TAKEAWAYS.map((s, i) => (
          <div
            key={s.text} className="ob-sticky"
            style={{
              left: STICKY.left - TAKE.x + (i % 4) * (STICKY.width + STICKY.gap) + s.dx, top: STICKY.top - TAKE.y + Math.floor(i / 4) * (STICKY.height + STICKY.gap) + s.dy,
              width: STICKY.width, height: STICKY.height,
            }}
          >
            <span>{s.text}</span>
            {s.by ? <small>{s.by}</small> : null}
          </div>
        ))}
      </section>
    </div>
  );
}
