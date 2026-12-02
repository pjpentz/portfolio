import { archiveInOrder, archiveMedia, findArchiveProject, type ArchiveBlock, type ArchiveDemo, type ArchiveImage, type ArchiveMedia, type ArchiveProject, type ArchiveVideo } from '@portfolio/content';
import { DemoPlayback, MediaFrame, ProjectIntro, ProjectPagination, QuoteCard, VideoPlayback } from '@portfolio/ui';
import { demos } from '../demos.ts';
import { archiveHref } from '../after-hours/archive-return.ts';
import { archiveUrl } from '../after-hours/media.ts';
import type { ComponentProps } from 'react';
import { useMatches, type MetaFunction } from 'react-router';
import '../after-hours/rooms.css';
import { pageMeta } from '../share.ts';

/**
 * Each archive project has its own route, with the id `archive-<project id>`
 * (routes.ts). The route names the project rather than the URL, which can arrive
 * percent-encoded or with extra slashes and still match.
 */
const idOf = (routeId: string | undefined) => (routeId?.startsWith('archive-') ? routeId.slice('archive-'.length) : '');

// No generated route types: the route exists only while flags.afterHours is on.
export const meta: MetaFunction = ({ matches, location }) => {
  const project = findArchiveProject(idOf(matches.at(-1)?.id));
  if (!project) return [{ title: 'Page not found · Patrick Pentz' }, { name: 'robots', content: 'noindex' }];
  return pageMeta({ title: `${project.title} · Archive · Patrick Pentz`, description: project.line, path: location.pathname });
};

/**
 * One archive project: the case study header in its small form, a lead image,
 * then one to four short sections. Screens sit on the card surface; photos and
 * artwork fill it. Every screen takes one radius, the heroes' window shadow and,
 * where its edge would blend into the card, the heroes' hairline. Previous and next follow All's order: personal, product, then freelance.
 */
export default function ArchiveProject() {
  const project = findArchiveProject(idOf(useMatches().at(-1)?.id));
  if (!project) {
    return (
      <main id="content" tabIndex={-1} className="site-error">
        <h1 className="type-heading-1">Page not found</h1>
        <p className="type-lead"><a href="/archive">Back to the Archive</a></p>
      </main>
    );
  }
  const siblings = archiveInOrder;
  const index = siblings.indexOf(project);
  // In All's order, and back up to the Archive at either end, on the tab the visitor left.
  const archive = archiveHref();
  const back = { href: archive, label: 'Back to', title: 'Archive', up: true };
  const link = (p: ArchiveProject | undefined, label: string) => (p ? { href: `/archive/${p.id}`, label, title: p.title, shortTitle: p.shortTitle } : back);
  return (
    <main id="content" tabIndex={-1} className="room-page">
      <ProjectIntro
        breadcrumbs={{ trail: [{ label: 'Home', href: '/' }, { label: 'Archive', href: archive }], current: project.title }}
        title={project.title}
        summary={project.line}
        meta={[{ label: 'Company', value: project.company }, { label: 'Year', value: project.year }]}
        links={project.link?.href ? [{ label: project.link.label, href: project.link.href }] : []}
        layout="stacked"
      />
      <div className="archive-sections">
        {project.sections.map((section, i) => (
          <section key={section.title ?? i} className="archive-section" aria-label={section.title ?? project.title}>
            {section.title && <h2 className="type-body-xl">{section.title}</h2>}
            {section.blocks.map((block, j) => <Block key={j} block={block} lead={i === 0 && j === 0} />)}
          </section>
        ))}
      </div>
      <div className="archive-pagination">
        <ProjectPagination previous={link(siblings[index - 1], 'Previous project')} next={link(siblings[index + 1], 'Next project')} />
      </div>
    </main>
  );
}

function Block({ block, lead }: { block: ArchiveBlock; lead: boolean }) {
  if ('demo' in block) return <Demo {...block} />;
  if ('video' in block) return <Clip {...block.video} />;
  if ('gallery' in block) return <Gallery photos={block.gallery} columns={block.columns} caption={block.caption} credit={block.credit} />;
  if ('stack' in block) {
    const stacked = <div className="archive-stack">{block.stack.map(image => <Figure key={image.file} image={image} eager={lead} />)}</div>;
    const beside = <Figure image={block.beside} eager={lead} />;
    // In reading order: the tall piece first when it sits on the left.
    return (
      <div className="archive-images archive-stacked" data-side={block.side}>
        {block.side === 'left' ? <>{beside}{stacked}</> : <>{stacked}{beside}</>}
      </div>
    );
  }
  if ('quotes' in block) {
    return (
      <div className="archive-quotes">
        {block.quotes.map(quote => <QuoteCard key={quote.text} text={quote.text} source={quote.who} />)}
      </div>
    );
  }
  return (
    <div className="archive-images" data-count={block.images.length}>
      {block.images.map(image => <Figure key={image.file} image={image} eager={lead} wide={block.images.length === 1} />)}
    </div>
  );
}

/**
 * A desktop screen on its own gets the large radius when it fills the card's
 * width, the small one beside other pieces. In a set, a screen wider than half
 * the set counts as large. Phones and panels keep their own (`device`).
 */
function Figure({ image, eager, wide = false }: { image: ArchiveImage; eager: boolean; wide?: boolean }) {
  const media = archiveMedia[image.file];
  if (!media) return null;
  const look = image.kind ?? 'screen';
  const loading: Loading = { loading: eager ? 'eager' : 'lazy', decoding: 'async', ...(eager ? { fetchPriority: 'high' } : {}) };
  return (
    <figure className="archive-figure" data-look={look} data-inset={image.inset}>
      {image.caption && <figcaption className="archive-figure-caption type-label-md">{image.caption}</figcaption>}
      {media.set ? (
        <ScreenSet set={media.set} alt={image.alt} wide={wide} loading={loading} />
      ) : (
        <img
          className={look === 'screen' ? 'archive-screen' : undefined}
          data-size={look === 'screen' && wide ? 'large' : undefined}
          data-device={look === 'screen' ? media.device : undefined}
          src={archiveUrl(media.file)}
          alt={image.alt}
          width={media.width}
          height={media.height}
          {...loading}
        />
      )}
    </figure>
  );
}

type Loading = Pick<ComponentProps<'img'>, 'loading' | 'decoding' | 'fetchPriority'>;

/** A set of screens, each at its place in the set, read as one image. */
function ScreenSet({ set, alt, wide, loading }: { set: NonNullable<ArchiveMedia['set']>; alt: string; wide: boolean; loading: Loading }) {
  const percent = (n: number) => `${(n * 100).toFixed(3)}%`;
  return (
    <div className="archive-set" role="img" aria-label={alt} style={{ aspectRatio: `${set.width} / ${set.height}` }}>
      {set.pieces.map(piece => (
        <img
          key={piece.file}
          className="archive-screen"
          data-size={wide && piece.width / set.width > 0.5 ? 'large' : undefined}
          data-device={piece.device}
          style={{ left: percent(piece.x / set.width), top: percent(piece.y / set.height), width: percent(piece.width / set.width) }}
          src={archiveUrl(piece.file)}
          alt=""
          width={piece.width}
          height={piece.height}
          {...loading}
        />
      ))}
    </div>
  );
}

/** A loop of the work in use, framed like a screen on the card. Both clips' edges are light gray. */
function Clip({ file, poster, width, height, label, description }: ArchiveVideo) {
  return (
    <figure className="archive-figure archive-clip">
      <div className="archive-clip-frame archive-screen" style={{ aspectRatio: `${width} / ${height}` }}>
        <VideoPlayback src={archiveUrl(file)} poster={archiveUrl(poster)} label={label} description={description} />
      </div>
    </figure>
  );
}

/**
 * One card, an even grid of 3:2 photos inside it. Screens in the grid, such as a
 * flow's slides, take the screens' edge and shadow and a wider gap. A caption
 * sits above the grid and a credit below it, in the same small type.
 */
function Gallery({ photos, columns, caption, credit }: { photos: ArchiveImage[]; columns: 2 | 3; caption?: string; credit?: string }) {
  const screens = photos.every(photo => (photo.kind ?? 'screen') === 'screen');
  return (
    <figure className="archive-figure archive-gallery" data-columns={columns} data-look={screens ? 'screen' : undefined}>
      {caption && <figcaption className="archive-figure-caption type-label-md">{caption}</figcaption>}
      {photos.map(photo => {
        const media = archiveMedia[photo.file];
        if (!media) return null;
        const screen = (photo.kind ?? 'screen') === 'screen';
        return (
          <img
            key={photo.file}
            className={screen ? 'archive-gallery-photo archive-screen' : 'archive-gallery-photo'}
            data-shape={photo.shape}
            data-device={screen ? media.device : undefined}
            src={archiveUrl(media.file)}
            alt={photo.alt}
            width={media.width}
            height={media.height}
            loading="lazy"
            decoding="async"
          />
        );
      })}
      {credit && <p className="archive-figure-caption archive-gallery-credit type-label-sm">{credit}</p>}
    </figure>
  );
}

/** A coded scene on the site's 4:3 card, as a project's highlights play. */
function Demo({ demo, label }: ArchiveDemo) {
  const load = demos[demo];
  return (
    <MediaFrame placeholder={label}>
      <DemoPlayback key={demo} load={load} label={label} placeholder={label} />
    </MediaFrame>
  );
}

