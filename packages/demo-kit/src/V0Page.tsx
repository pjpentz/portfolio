import { memo } from 'react';
import { LineIcon } from './icons.tsx';

/**
 * When the page was captured. July 2026 is the GummyGrab capture recording;
 * October 2026 adds the ChatGPT plan pill, drops Resources and says Log In.
 */
export type V0Snapshot = '2026-07' | '2026-10';

/**
 * A simplified, real-size approximation of the v0.app home page in the
 * recordings. Its content column is 1216px and centered, so narrowing the window
 * to 1440 re-centers the page as it did in the capture. Not an import of v0.
 * Dark colors follow Patrick's October 2026 dark capture at 1440.
 */
export const V0Page = memo(function V0Page({ snapshot = '2026-07' }: { snapshot?: V0Snapshot }) {
  const october = snapshot === '2026-10';
  return (
    <div className="v0">
      <header className="v0-nav">
        <span className="v0-logo">v0</span>
        <nav className="v0-links">
          <span>Templates<LineIcon name="chevronDown" size={14} /></span>
          {!october && <span>Resources<LineIcon name="chevronDown" size={14} /></span>}
          <span>Enterprise</span>
          <span>Pricing</span>
          <span>iOS</span>
          <span>Students</span>
          <span>FAQ</span>
        </nav>
        <span className="v0-auth"><span className="v0-sign-in">{october ? 'Log In' : 'Sign In'}</span><span className="v0-sign-up">Sign Up</span></span>
      </header>
      <section className={october ? 'v0-hero has-pill' : 'v0-hero'}>
        {october && <span className="v0-pill-link"><LineIcon name="spark" size={16} strokeWidth={1.5} />Use your <b>ChatGPT plan</b> in v0<LineIcon name="chevronRight" size={14} /></span>}
        <h2>What do you want to create?</h2>
        <div className="v0-prompt">
          <span className="v0-placeholder">Ask v0 to build…</span>
          <span className="v0-prompt-bar">
            <span className="v0-model"><LineIcon name="box" size={16} strokeWidth={1.75} />v0 Max<LineIcon name="chevronDown" size={14} /></span>
            <span className="v0-mic"><LineIcon name="mic" size={16} /></span>
          </span>
        </div>
        <div className="v0-chips">
          <span><LineIcon name="mail" size={16} strokeWidth={1.75} />Contact Form</span>
          <span><LineIcon name="image" size={16} strokeWidth={1.75} />Image Editor</span>
          <span><LineIcon name="shapes" size={16} strokeWidth={1.75} />Mini Game</span>
          <span><LineIcon name="activity" size={16} strokeWidth={1.75} />Finance Calculator</span>
          <span className="v0-round"><LineIcon name="refresh" size={16} strokeWidth={1.75} /></span>
        </div>
      </section>
      <section className="v0-templates">
        <div className="v0-templates-head">
          <h3>Start with a template</h3>
          <div className="v0-filters">
            <span><LineIcon name="shapes" size={16} strokeWidth={1.75} />Apps and Games</span>
            <span><LineIcon name="panels" size={16} strokeWidth={1.75} />Landing Pages</span>
            <span><LineIcon name="grid" size={16} strokeWidth={1.75} />Components</span>
            <span><LineIcon name="activity" size={16} strokeWidth={1.75} />Dashboards</span>
            <span className="v0-browse">Browse all<LineIcon name="chevronRight" size={16} /></span>
          </div>
        </div>
        <div className="v0-cards">
          <div className="v0-card v0-playground">
            <small>v0 Img Gen Playground</small>
            <i className="v0-line" style={{ width: 96 }} />
            <div className="v0-playground-form"><i /><i /><i /></div>
            <div className="v0-playground-input" />
            <div className="v0-playground-drops"><i /><i /></div>
            <div className="v0-playground-run" />
          </div>
          <div className="v0-card v0-brillance">
            <div className="v0-mini-nav"><b>Brillance</b><i /><i /><i /><span /></div>
            <p>Effortless custom contract<br />billing by Brillance</p>
            <i className="v0-line" style={{ width: 176 }} />
            <span className="v0-pill" />
            <div className="v0-mini-app" />
          </div>
          <div className="v0-card v0-camera">
            <p><em>I create, therefore I am</em></p>
            <div className="v0-camera-shot" />
          </div>
        </div>
      </section>
    </div>
  );
});
