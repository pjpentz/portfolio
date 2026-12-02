import { useState, type ReactNode } from 'react';
import { Breadcrumbs, Button, DisplayControl, FileIcon, Icon, IconButton, Link, PlayerControls, ProjectNavigationLink, Tooltip } from '@portfolio/ui';

/**
 * Each shown component as the inspector previews it, live: hover, press and
 * keyboard focus come from real interaction, the way the site gets them.
 */
export const PREVIEWS: Record<string, () => ReactNode> = {
  Button: () => (
    <div className="ds-preview-row">
      <Button appearance="outline" size="regular" icon="download" label="Resume" />
      <Button icon="download" label="Resume" />
    </div>
  ),
  IconButton: () => (
    <div className="ds-preview-row">
      <IconButton icon="github" label="Code on GitHub" />
      <IconButton icon="pencil-ruler" label="Design system" />
    </div>
  ),
  DisplayControl: () => (
    <div className="ds-preview-row">
      <DisplayControl icon="sun" label="Theme example" tooltip="Theme" />
      <DisplayControl text="Aa" label="Typeface example" tooltip="Typeface" />
    </div>
  ),
  Tooltip: () => <Tooltip label="Design system" inline />,
  PlayerControls: () => <Player />,
  Link: () => (
    <div className="ds-preview-row">
      <Link href="#components-navigation" art={<FileIcon />} label="Resume" />
      <Link href="https://www.linkedin.com/in/pjpentz/" icon="linkedin" label="LinkedIn" newTab />
    </div>
  ),
  Breadcrumbs: () => <Breadcrumbs trail={[{ label: 'Home', href: '#components-navigation' }, { label: 'Archive', href: '#components-navigation' }]} current="HPLA" />,
  ProjectNavigationLink: () => <ProjectNavigationLink href="#components-navigation" label="Previous project" title="MBC" direction="previous" />,
  Icon: () => (
    <div className="ds-preview-row">
      {(['download', 'linkedin', 'external', 'github'] as const).map(name => <Icon key={name} name={name} />)}
    </div>
  ),
};

/** A pill that plays and pauses, on a card the way a demo carries it. */
function Player() {
  const [playing, setPlaying] = useState(true);
  return (
    <div className="ds-player" data-player-host>
      <PlayerControls playing={playing} remaining={12} label="the example" onToggle={() => setPlaying(!playing)} />
    </div>
  );
}
