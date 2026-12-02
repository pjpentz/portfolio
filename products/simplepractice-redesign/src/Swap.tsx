import type { CSSProperties, ReactNode } from 'react';
import { Sidebar, type Page } from './AppShell.tsx';
import { Calendar } from './Calendar.tsx';
import { ClientList, type ClientListProps } from './ClientList.tsx';
import { ClientProfile, type ClientProfileProps } from './ClientProfile.tsx';
import { Inbox, type InboxProps } from './Inbox.tsx';
import type { Week } from './sample.ts';

/** Props a page may take while it's shown, such as a hovered row. */
export type PageProps = { inbox?: InboxProps; clients?: ClientListProps; profile?: ClientProfileProps };

const entering = (enter: number | undefined): CSSProperties | undefined =>
  enter !== undefined && enter < 1 ? ({ '--enter': Math.max(0, enter) } as CSSProperties) : undefined;

/**
 * Content arriving: while `enter` runs 0..1 its blocks rise in one after
 * another (motion.css). Without it, or at 1, it renders the content alone.
 * `className` goes on the arriving layer, such as `spr-side-layer` for a sidebar.
 */
export function Entering({ enter, className, children }: { enter?: number; className?: string; children: ReactNode }) {
  const style = entering(enter);
  return style ? <div className={className ? `${className} spr-entering` : 'spr-entering'} style={style}>{children}</div> : children;
}

/**
 * A page by name. While `enter` runs 0..1 the page's surface is already in
 * place, as when a real app routes, and its blocks rise in one after another
 * (motion.css). Without it, or at 1, the page rests.
 */
export function PageView({ page, enter, props = {} }: { page: Page; enter?: number; props?: PageProps }) {
  const content = page === 'calendar' ? <Calendar />
    : page === 'inbox' ? <Inbox {...props.inbox} />
    : page === 'clients' ? <ClientList {...props.clients} />
    : <ClientProfile {...props.profile} />;
  return <Entering enter={enter}>{content}</Entering>;
}

/**
 * The second tier for a section, for AppShell's `sidebar`. While `enter` runs
 * 0..1 its title and rows rise in after one another; the footer, the same in
 * every section, stays put. `week` is the calendar's, for its month.
 */
export function SidebarView({ page, enter, week }: { page: Page; enter?: number; week?: Week }) {
  return <Entering enter={enter} className="spr-side-layer"><Sidebar page={page} week={week} /></Entering>;
}
