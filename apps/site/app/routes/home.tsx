import { useEffect, useState } from 'react';
import { experience, hero, projects } from '@portfolio/content';
import { HomeHero } from '@portfolio/ui';
import { HomeSections } from '../home-sections.tsx';
import { cardStills } from '../still-pages.ts';
import { PageStills } from '../still-markup/index.tsx';
import type { Route } from './+types/home';
import './home.css';
import { pageMeta } from '../share.ts';

/**
 * The Experience heading's year count, worked out at build time. Counted again in
 * the browser, it would disagree with the prerendered page once the year turns over
 * before the next deploy, or on a visitor's wrong clock, and React would redraw the page.
 */
export function loader() {
  return { duration: experience.duration };
}

/** Coming back to the home page later renders it fresh, so it counts in the browser and waits on no request. */
export function clientLoader() {
  return { duration: experience.duration };
}

export function meta({ location }: Route.MetaArgs) {
  return pageMeta({ title: 'Patrick Pentz · Product designer', description: 'Product design you can count on. Senior product designer who builds.', path: location.pathname });
}

/**
 * The first page a visit opens on plays a short entrance (home.css). It's in
 * the prerendered HTML, so it runs before the page hydrates. Coming back to
 * the home page later shows it at once.
 */
let firstPage = true;

/** Every card's hero opens on a coded still on the page a visit lands on. */
const stills = cardStills(projects);

export default function Home({ loaderData }: Route.ComponentProps) {
  const [entering] = useState(() => firstPage);
  useEffect(() => {
    firstPage = false;
  }, []);
  return (
    <main id="content" tabIndex={-1} className={entering ? 'home is-entering' : 'home'}>
      <PageStills stills={stills}>
        <HomeHero title={hero.title} subtitle={hero.subtitle} musicSubtitle={hero.musicSubtitle} />
        <HomeSections duration={loaderData.duration} />
      </PageStills>
    </main>
  );
}
