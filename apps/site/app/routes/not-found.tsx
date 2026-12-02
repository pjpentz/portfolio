import type { Route } from './+types/not-found';

// Any URL without a route. The build prerenders /404 and copies it to the
// 404.html that static hosts serve for unknown paths; it then hydrates here.
export function meta(_: Route.MetaArgs) {
  return [{ title: 'Page not found · Patrick Pentz' }, { name: 'robots', content: 'noindex' }];
}

export default function NotFound() {
  return (
    <main id="content" tabIndex={-1} className="site-error">
      <h1 className="type-heading-1">Page not found</h1>
      <p className="type-lead"><a href="/">Back to the home page</a></p>
    </main>
  );
}
