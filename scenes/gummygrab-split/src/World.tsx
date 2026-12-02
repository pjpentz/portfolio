import { useDemo } from '@portfolio/demo-engine/react';
import { ChromeWindow, DownloadBubble, DownloadPulse, ToolbarButton, V0Page } from '@portfolio/demo-kit';
import { extensionIcon, Popup } from '@portfolio/ui-gummygrab';
import { allImages, images } from './assets.ts';
import { CaptureWindow } from './CaptureWindow.tsx';
import { FigmaWindow, QuickActions } from './Figma.tsx';
import { DragImage, Finder } from './Finder.tsx';
import { CAPTURE, CHROME, FIGMA, FINDER, POPUP, WORLD } from './script.ts';
import { downloadItems, finderFiles, productState, SPOTS } from './state.ts';

/** Where a row sits relative to the pointer when the drag starts: the grabbed row stays under it. */
const GRAB = { x: -78, y: -92 };

export function World() {
  const { t, script, hovered, pressed, probing, cursor, theme } = useDemo();
  const state = productState(script, t, theme);
  const set = images(theme);
  const finderInFront = state.finder.front;
  const finder = <Finder {...state.finder} pieces={set.piece} bare={probing} style={{ left: FINDER.x, top: FINDER.y, width: FINDER.width, height: FINDER.height }} />;
  return (
    <div className="ggs-world">
      {!probing && <Preload urls={allImages(theme)} />}
      <ChromeWindow
        address="v0.app"
        style={{ left: CHROME.x, top: CHROME.y, width: CHROME.width, height: CHROME.height }}
        extensions={
          <ToolbarButton name="extension" open={state.popupOpen} hovered={hovered('extension')} pressed={pressed('extension')}>
            <img src={extensionIcon} width={16} height={16} alt="" draggable={false} />
          </ToolbarButton>
        }
        downloads={{ open: state.downloads.bubble > 0, tint: state.downloads.tint, ring: state.downloads.ring }}
        overlays={<>
          {state.downloads.bubble > 0 && <DownloadBubble items={downloadItems(theme)} progress={state.downloads.bubble} />}
          {state.downloads.pulses.map((progress, i) => <DownloadPulse key={i} progress={progress} />)}
        </>}
      >
        {!probing && <V0Page snapshot="2026-10" />}
      </ChromeWindow>
      {state.popupOpen && (
        // Anchored by its right edge, so it stays under the toolbar button as it shrinks.
        <Popup {...state.popup} hovered={hovered} pressed={pressed} style={{ right: WORLD.width - (CHROME.x + CHROME.width - POPUP.right), top: CHROME.y + POPUP.top }} />
      )}
      {state.capture.open && (
        <CaptureWindow
          pieces={set.piece}
          scroll={state.capture.scroll}
          viewport={CAPTURE.viewport}
          bare={probing}
          style={{ left: CAPTURE.x, top: CAPTURE.y, width: CAPTURE.width, opacity: state.capture.opacity }}
        />
      )}
      {!finderInFront && finder}
      <FigmaWindow
        {...state.figma}
        images={set}
        spots={SPOTS}
        bare={probing}
        style={{ left: FIGMA.x, top: FIGMA.y, width: FIGMA.width, height: FIGMA.height }}
        actions={state.figma.actions && <QuickActions {...state.figma.actions} hovered={hovered} />}
      />
      {finderInFront && finder}
      {state.dragging && cursor && !probing && <DragImage pieces={set.piece} files={finderFiles(theme)} at={{ x: cursor.x + GRAB.x, y: cursor.y + GRAB.y }} />}
    </div>
  );
}

/**
 * Fetches the theme's screenshots when the scene mounts, at low priority, so each
 * is ready before its moment instead of popping in. About 255 KB per theme.
 */
function Preload({ urls }: { urls: string[] }) {
  return (
    <div hidden>
      {urls.map(url => <img key={url} src={url} alt="" decoding="async" fetchPriority="low" />)}
    </div>
  );
}
