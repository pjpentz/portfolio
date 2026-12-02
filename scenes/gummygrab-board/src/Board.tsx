import { Fragment, memo } from 'react';
import { SECTIONS } from './data.ts';
import { BOARD } from './script.ts';

/**
 * The plugin's output: a section per category with its name, four screenshots
 * resized to their capture width, and an underlined "URL" link under each, made
 * from the URL SVGs. At this zoom the links are about 3px tall, as in Figma.
 */
export const Board = memo(function Board({ opacity }: { opacity: number }) {
  return (
    <div className="gb-board" style={{ opacity, visibility: opacity > 0 ? 'visible' : 'hidden' }}>
      {SECTIONS.map(section => (
        <Fragment key={section.category}>
          <span className="gb-section-label" style={{ left: BOARD.x, top: section.y, height: BOARD.labelHeight }}>{section.category}</span>
          <div className="gb-section" style={{ left: BOARD.x, top: section.y + BOARD.labelHeight + BOARD.labelGap, width: BOARD.width, height: BOARD.bodyHeight }} />
          {section.shots.map(shot => (
            <Fragment key={shot.capture.id}>
              <img className="gb-shot" src={shot.capture.src} alt="" draggable={false} decoding="async" style={{ left: shot.x, top: shot.y, width: BOARD.shot.width, height: BOARD.shot.height }} />
              <span className="gb-url" style={{ left: shot.x, top: shot.y + BOARD.shot.height + 3 }}>URL</span>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  );
});
