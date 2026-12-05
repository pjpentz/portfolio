import type { Page } from './AppShell.tsx';
import { Calendar } from './Calendar.tsx';
import { ClientList, type ClientListProps } from './ClientList.tsx';
import { ClientProfile, type ClientProfileProps } from './ClientProfile.tsx';
import { Entering, SidebarView } from './Entering.tsx';
import { Inbox, type InboxProps } from './Inbox.tsx';

export { Entering, SidebarView };

/** Props a page may take while it's shown, such as a hovered row. */
export type PageProps = { inbox?: InboxProps; clients?: ClientListProps; profile?: ClientProfileProps };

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
