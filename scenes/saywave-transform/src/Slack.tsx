import { target } from '@portfolio/demo-engine/react';
import { slackVideo } from '@portfolio/ui-saywave';
import { Icon } from './icons.tsx';
import { WINDOW } from './script.ts';

/**
 * Slack's conversation, as a desktop window drawn at real size in the portfolio's
 * colors and window look: the channel header with the traffic lights, the
 * messages and the composer. The rail and sidebar are left out on purpose, so
 * the eye goes to the composer and the pill. Avatars are initials tiles.
 * Portfolio UI around the product, not Saywave UI, so it uses the portfolio's
 * tokens.
 *
 * Cursor targets:
 *  - pane: the message list, where the cursor rests (arrow)
 *  - composer: the message box (I-beam)
 */

const initials = (name: string) => name.split(' ').map(part => part[0]).join('');

export type ComposerProps = {
  /** What the composer holds: empty until the paste. */
  text: string;
  textOpacity: number;
  /** The "Message #channel" hint, which the paste and the loop's clear trade places with. */
  placeholderOpacity: number;
  /** While the loop clears it, the text fades out of the flow and the caret waits at the start. */
  clearing: boolean;
  caret: boolean;
};

function Composer({ text, textOpacity, placeholderOpacity, clearing, caret }: ComposerProps) {
  return (
    <div className="sx-composer" {...target('composer', 'iBeam')}>
      <span className="sx-composer-plus"><Icon name="plus" size={18} /></span>
      <div className="sx-composer-field">
        <span className="sx-placeholder" style={{ opacity: placeholderOpacity }}>{`Message #${slackVideo.channel}`}</span>
        {text && <span className={clearing ? 'sx-clearing' : undefined} style={{ opacity: textOpacity }}>{text}</span>}
        <span className="sx-caret" style={{ opacity: caret ? 1 : 0 }} />
      </div>
      <span className="sx-composer-send" data-ready={text ? '' : undefined}><Icon name="send" size={18} strokeWidth={1.5} fill="currentColor" /></span>
    </div>
  );
}

function Message({ author, time, lines }: { author: string; time: string; lines: readonly string[] }) {
  return (
    <div className="sx-message">
      <span className="sx-avatar">{initials(author)}</span>
      <div className="sx-message-body">
        <div className="sx-message-head"><span className="sx-author">{author}</span><span className="sx-time">{time}</span></div>
        {lines.map(line => <div key={line}>{line}</div>)}
      </div>
    </div>
  );
}

export function SlackWindow({ composer }: { composer: ComposerProps }) {
  const [patrick, maya] = slackVideo.messages;
  return (
    <div className="sx-window" style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
      <div className="sx-header">
        <span className="sx-lights"><i /><i /><i /></span>
        <Icon name="hash" size={18} strokeWidth={2} />
        {slackVideo.channel}
        <Icon name="chevron" size={14} />
      </div>
      <div className="sx-pane" {...target('pane')}>
        {patrick && <Message author={patrick.author} time={patrick.time} lines={patrick.lines} />}
        {maya && <Message author={maya.author} time={maya.time} lines={maya.lines} />}
      </div>
      <Composer {...composer} />
    </div>
  );
}
