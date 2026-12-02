import { target } from '@portfolio/demo-engine/react';
import { reviewVideo as sample } from '@portfolio/ui-saywave';
import { MAIL } from './script.ts';

export type MailBody = {
  /** What the body holds: empty until the paste. */
  text: string;
  opacity: number;
  /** While the loop clears it, the text fades out of the flow and the caret waits at the start. */
  clearing: boolean;
};

/**
 * A mail compose window in the portfolio's neutral colors and window look, with
 * no app branding: a title bar with Send, To and Subject, and the body with the
 * caret. Scene-only host UI. Send is never pressed: the video ends unsent.
 *
 * Cursor targets:
 *  - mail.bar: the title bar, clicked to bring Mail to the front (arrow)
 *  - mail.body: the message body, where the cursor rests (I-beam)
 */
export function MailWindow({ caret, body, raised, opacity }: { caret: boolean; body: MailBody; raised: boolean; opacity: number }) {
  return (
    <div className="sr-mail" data-layer={raised ? 2 : undefined} style={{ left: MAIL.x, top: MAIL.y, width: MAIL.width, height: MAIL.height, opacity: opacity < 1 ? opacity : undefined }}>
      <div className="sr-mail-bar" {...target('mail.bar')}>
        <span className="sr-mail-lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="sr-mail-title type-label-md">{sample.subject}</span>
        <svg className="sr-mail-send" data-ready={body.text ? '' : undefined} width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M3.5 11 20.5 3.5 13 20.5l-2.3-7.2z" />
        </svg>
      </div>
      <div className="sr-mail-row">
        <span className="sr-mail-label type-label-md">To:</span>
        <span className="sr-mail-chip type-label-md">{sample.to}</span>
      </div>
      <div className="sr-mail-row">
        <span className="sr-mail-label type-label-md">Subject:</span>
        <span className="type-label-md">{sample.subject}</span>
      </div>
      <div className="sr-mail-body type-lead" {...target('mail.body', 'iBeam')}>
        {body.text && <span className={body.clearing ? 'sr-mail-clearing' : undefined} style={{ opacity: body.opacity }}>{body.text}</span>}
        <span className="sr-caret" style={{ opacity: caret ? 1 : 0 }} />
      </div>
    </div>
  );
}
