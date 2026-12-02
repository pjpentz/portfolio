import './story-section.css';

export type StorySectionProps = {
  title: string;
  body: string;
  /** Visual style stays body/xl; the level follows the page outline. */
  level?: 3 | 4;
};

/** A story block on a project page: a short heading over one paragraph. */
export function StorySection({ title, body, level = 3 }: StorySectionProps) {
  const Heading = level === 3 ? 'h3' : 'h4';
  return (
    <div className="story-section">
      <Heading className="type-body-xl">{title}</Heading>
      <p className="type-body-prose">{body}</p>
    </div>
  );
}
