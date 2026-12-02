import type { CSSProperties, ReactNode } from 'react';
import { Icon, Logo } from './icons.tsx';

export type AppShellProps = {
  /** The page right of the sidebar and below the top bar. */
  children?: ReactNode;
  style?: CSSProperties;
};

const SIDEBAR: { label: string; icon: Parameters<typeof Icon>[0]['name']; active?: boolean }[] = [
  { label: 'Calendar', icon: 'calendar' },
  { label: 'Clients', icon: 'people', active: true },
  { label: 'Billing', icon: 'creditCard' },
  { label: 'Insurance', icon: 'verifiedUser' },
  { label: 'Analytics', icon: 'chart' },
  { label: 'Account activity', icon: 'eye' },
  { label: 'Reminders', icon: 'bell' },
  { label: 'Settings', icon: 'gear' },
];

/**
 * SimplePractice's frame at 1440 wide: the blue top bar and the sidebar with
 * Clients selected. Everything here is static; the page goes in `children`.
 */
export function AppShell({ children, style }: AppShellProps) {
  return (
    <div className="sp-app" style={style}>
      <div className="sp-topnav">
        <Logo className="sp-logo" />
        <span className="sp-search"><Icon name="search" size={16} /><span>Search Clients</span></span>
        <span className="sp-income">
          <Icon name="incomeTrend" size={24} className="sp-income-icon" />
          <span><span className="sp-income-label">Avg income</span><span className="sp-income-value">$445.00</span></span>
        </span>
        <span className="sp-nav-actions">
          <span className="sp-nav-action"><Icon name="plus" size={16} />Create</span>
          <span className="sp-nav-action"><Icon name="requests" size={16} />Requests</span>
          <span className="sp-nav-action"><Icon name="messages" size={16} />Messages</span>
          <span className="sp-referral">Get $100 for referrals</span>
          <span className="sp-nav-divider" />
          <span className="sp-avatar">H</span>
        </span>
      </div>
      <div className="sp-sidebar">
        {SIDEBAR.map(item => (
          <span key={item.label} className={item.active ? 'sp-side-item is-active' : 'sp-side-item'}>
            <Icon name={item.icon} size={20} />
            {item.label}
          </span>
        ))}
        <span className="sp-side-rule" />
        <span className="sp-side-item"><Icon name="recent" size={20} />Recently viewed<Icon name="chevronRight" size={16} className="sp-side-chevron" /></span>
      </div>
      <div className="sp-main">{children}</div>
    </div>
  );
}

export type PageLayerProps = {
  /** 0..1. */
  opacity?: number;
  /** How far below its place the layer sits, in pixels, as it rises in. */
  lift?: number;
  children?: ReactNode;
};

/**
 * A layer of the page that fades and rises as the app moves between pages or
 * tabs. The app frame stays put; only what changes moves. Its children keep
 * their page coordinates.
 */
export function PageLayer({ opacity = 1, lift = 0, children }: PageLayerProps) {
  if (opacity <= 0) return null;
  const moving = opacity < 1 || lift !== 0;
  return <div className="sp-page-layer" style={moving ? { opacity, transform: lift ? `translateY(${lift}px)` : undefined } : undefined}>{children}</div>;
}
