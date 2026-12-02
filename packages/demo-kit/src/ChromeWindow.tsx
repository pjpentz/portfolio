import type { CSSProperties, ReactNode } from 'react';
import { mix } from '@portfolio/demo-engine';
import { cx, target } from '@portfolio/demo-engine/react';
import { DownloadIcon, LineIcon, MoreIcon } from './icons.tsx';

export type ChromeWindowProps = {
  /** Shown in the address bar. */
  address: string;
  /** Extension buttons, drawn before the extensions (puzzle) icon. Use ToolbarButton. */
  extensions?: ReactNode;
  /** The downloads button. */
  downloads?: DownloadsButtonState;
  /** UI anchored to the window above the page: DownloadBubble, DownloadPulse. */
  overlays?: ReactNode;
  /** Placement and size: left, top, width, height. */
  style?: CSSProperties;
  /** The page. */
  children?: ReactNode;
};

export type DownloadsButtonState = {
  /** 0..1: how blue the icon is. Chrome turns it blue as a download lands, then fades it back. */
  tint?: number;
  /** 0..1 around the progress ring while a download runs; omit when idle. */
  ring?: number;
  /** The download bubble is open. */
  open?: boolean;
};

/**
 * A simplified single-row Chrome window at real size: traffic lights, address
 * bar, extension, downloads and menu buttons, and the page below a 48px toolbar.
 * The product, not the browser, should carry the frame, so tabs and navigation
 * are left out. It only draws; scenes pose it with props.
 *
 * Cursor targets: downloads, page, and whatever the extensions slot adds.
 */
export function ChromeWindow({ address, extensions, downloads = {}, overlays, style, children }: ChromeWindowProps) {
  return (
    <div className="kit-chrome" style={style}>
      <div className="kit-chrome-toolbar">
        <span className="kit-chrome-lights"><i /><i /><i /></span>
        <span className="kit-chrome-address"><LineIcon name="tune" size={16} /><span>{address}</span></span>
        <span className="kit-chrome-tools">
          {extensions}
          <span className="kit-chrome-tool"><LineIcon name="puzzle" size={18} strokeWidth={1.75} /></span>
          <span
            className={cx('kit-chrome-tool', 'kit-chrome-downloads', downloads.open && 'is-open')}
            style={{ '--tint': `${(downloads.tint ?? 0) * 100}%` } as CSSProperties}
            {...target('downloads')}
          >
            <DownloadIcon size={20} />
            {downloads.ring !== undefined && (
              <svg className="kit-chrome-ring" viewBox="0 0 32 32" aria-hidden="true">
                <circle cx="16" cy="16" r="13" pathLength="1" strokeDasharray={`${downloads.ring} 1`} />
              </svg>
            )}
          </span>
          <span className="kit-chrome-tool"><MoreIcon size={20} /></span>
        </span>
      </div>
      <div className="kit-chrome-page" {...target('page')}>{children}</div>
      {overlays}
    </div>
  );
}

/** A round toolbar button, such as an extension's. `name` is its cursor target. */
export function ToolbarButton({ name, open = false, hovered = false, pressed = false, children }: { name: string; open?: boolean; hovered?: boolean; pressed?: boolean; children: ReactNode }) {
  return (
    <span className={cx('kit-chrome-tool', open && 'is-open', hovered && 'is-hover', pressed && 'is-pressed')} {...target(name)}>
      {children}
    </span>
  );
}

/** One file in the download bubble. Chrome wraps long names; pass the lines as they wrap. */
export type DownloadItem = { name: readonly string[]; meta: string };

/**
 * Chrome's download bubble under the downloads button, newest file first.
 * `progress` (0..1) fades and lowers it into place as it opens.
 *
 * Cursor target: bubble.
 */
export function DownloadBubble({ items, progress }: { items: readonly DownloadItem[]; progress: number }) {
  return (
    <div className="kit-chrome-bubble" data-layer="2" style={{ opacity: progress, transform: `translateY(${mix(-4, 0, progress)}px)` }} {...target('bubble')}>
      {items.map(item => (
        <div key={item.name.join('')} className="kit-chrome-download">
          <span className="kit-chrome-file"><LineIcon name="fileImage" size={16} strokeWidth={2} /></span>
          <span>
            <span className="kit-chrome-name">{item.name.map((line, i) => <span key={i}>{i > 0 && <br />}{line}</span>)}</span>
            <span className="kit-chrome-meta">{item.meta}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** Chrome's download indicator: a download rises straight up into the toolbar button and fades as it arrives. */
export function DownloadPulse({ progress }: { progress: number }) {
  if (progress <= 0 || progress >= 1) return null;
  return (
    <span
      className="kit-chrome-pulse"
      style={{
        opacity: Math.min(1, progress / 0.2, (1 - progress) / 0.25),
        transform: `translateY(${mix(360, 16, progress)}px) scale(${mix(1, 0.6, Math.max(0, progress - 0.7) / 0.3)})`,
      }}
    >
      <DownloadIcon size={24} />
    </span>
  );
}
