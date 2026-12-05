import { createContext, useContext, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ComponentType, type ReactNode, type Ref } from 'react';
import './visually-hidden.css';

/**
 * Buttons and links share a look but not a behavior. An action with an href is
 * a link (Enter activates it); without one it's a button (Enter or Space).
 * Internal links go through the host's router link, which the site provides
 * with <LinkProvider>; components never import a router themselves. The host's
 * link sets data-pending while the page it opens is loading, and each component
 * holds its pressed look then, so a click on a slow connection shows it landed.
 */

export type LinkComponent = ComponentType<{ to: string; className?: string; children?: ReactNode; ref?: Ref<HTMLAnchorElement> } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>>;

const LinkContext = createContext<LinkComponent | null>(null);

export function LinkProvider({ component, children }: { component: LinkComponent; children: ReactNode }) {
  return <LinkContext.Provider value={component}>{children}</LinkContext.Provider>;
}

type Common = { className?: string; children?: ReactNode };
export type LinkActionProps = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children' | 'type'> & {
  href: string;
  /** Opens in a new tab and says so to screen readers. */
  newTab?: boolean;
  ref?: Ref<HTMLAnchorElement>;
};
export type ButtonActionProps = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & {
  href?: undefined;
  /** Link-only props, so a button can't silently take them. */
  newTab?: never;
  download?: never;
  ref?: Ref<HTMLButtonElement>;
};
export type ActionProps = LinkActionProps | ButtonActionProps;

/** Absolute URLs, mail links, downloads and files leave the app; everything else is a route. */
const isExternal = (href: string, download: unknown) =>
  /^([a-z][a-z\d+.-]*:|\/\/)/i.test(href) || download !== undefined || /\.[a-z\d]+$/i.test(href.split(/[?#]/)[0] ?? '');

export function Action(props: ActionProps) {
  const Link = useContext(LinkContext);
  if (props.href === undefined) {
    const { children, type = 'button', ...rest } = props;
    return <button type={type} {...rest}>{children}</button>;
  }
  const { href, newTab, children, ...rest } = props;
  const content = (
    <>
      {children}
      {newTab && <span className="visually-hidden"> (opens in a new tab)</span>}
    </>
  );
  const target = newTab ? { target: '_blank', rel: 'noreferrer' } : {};
  if (Link && !isExternal(href, rest.download)) return <Link to={href} {...rest} {...target}>{content}</Link>;
  return <a href={href} {...rest} {...target}>{content}</a>;
}
