import { useDemo } from '@portfolio/demo-engine/react';
import { ChromeWindow, DownloadBubble, DownloadPulse, ToolbarButton, V0Page, type DownloadItem } from '@portfolio/demo-kit';
import { extensionIcon, Popup } from '@portfolio/ui-gummygrab';
import { BROWSER, POPUP } from './script.ts';
import { productState } from './state.ts';

// Chrome names the file from the section, capture time, section time and width.
// Split where the recording's bubble wraps it.
const DOWNLOADS: readonly DownloadItem[] = [{ name: ['Home_20260605054828197_20260', '605054810768_1440.png'], meta: '360 KB • Done' }];

export function World() {
  const { t, script, hovered, pressed, probing } = useDemo();
  const state = productState(script, t);
  const popupLeft = BROWSER.x + state.browserWidth - POPUP.right - POPUP.width;
  return (
    <div className="gg-world">
      <ChromeWindow
        address="v0.app"
        style={{ left: BROWSER.x, top: BROWSER.y, width: state.browserWidth, height: BROWSER.height }}
        extensions={
          <ToolbarButton name="extension" open={state.popupOpen} hovered={hovered('extension')} pressed={pressed('extension')}>
            <img src={extensionIcon} width={16} height={16} alt="" draggable={false} />
          </ToolbarButton>
        }
        downloads={{
          open: state.bubble > 0,
          tint: state.downloadsActive ? 1 - state.downloadsSettle : 0,
          ring: state.downloading ? state.pulses[0]?.progress ?? 0 : undefined,
        }}
        overlays={<>
          {state.bubble > 0 && <DownloadBubble items={DOWNLOADS} progress={state.bubble} />}
          {state.pulses.map((pulse, i) => <DownloadPulse key={i} progress={pulse.progress} />)}
        </>}
      >
        {!probing && <V0Page />}
      </ChromeWindow>
      {state.popupOpen && <Popup {...state.popup} hovered={hovered} pressed={pressed} style={{ left: popupLeft, top: BROWSER.y + POPUP.top }} />}
    </div>
  );
}
