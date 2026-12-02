import type { ReactNode } from 'react';
import { ONBOARDING_WINDOW } from './wizard.ts';

/**
 * The window macOS draws around the page. WindowManager opens it with
 * a title bar without chrome, so the page fills the whole window, under the
 * traffic lights `trafficLightPosition: { x: 24, y: 16 }` puts at its top left.
 * It is not resizable, minimizable or maximizable, so only Close is lit.
 */
function TrafficLights() {
  return (
    <div className="onboarding-traffic-lights" aria-hidden="true">
      <span className="onboarding-traffic-light onboarding-traffic-close" />
      <span className="onboarding-traffic-light" />
      <span className="onboarding-traffic-light" />
    </div>
  );
}

export type OnboardingWindowProps = {
  /** The window's top left in world coordinates. It grows and shrinks downward from here. */
  position: { x: number; y: number };
  /** Its height now: 274 on the intro, 424 elsewhere, tweened in between. */
  height: number;
  children: ReactNode;
};

/**
 * Onboarding's BrowserWindow: 400 wide, with the shared demo window look
 * (corner radius and the drop from look.css). Its `.sw` wrapper scopes the
 * product's CSS, and it is inert and ignores the visitor's pointer, like the
 * overlay.
 */
export function OnboardingWindow({ position, height, children }: OnboardingWindowProps) {
  return (
    <div className="sw" inert style={{ position: 'absolute', left: position.x, top: position.y, width: ONBOARDING_WINDOW.width, height }}>
      <div className="onboarding-os-window">
        {children}
        <TrafficLights />
      </div>
    </div>
  );
}
