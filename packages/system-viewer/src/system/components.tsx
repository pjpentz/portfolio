import type { ReactNode } from 'react';
import { Breadcrumbs, Button, DisplayControl, FileIcon, Icon, ICON_NAMES, IconButton, Link, PlayerControls, PlayerControlsLoading, ProjectNavigationLink, Tooltip } from '@portfolio/ui';
import { componentSectionId, cx } from './data.ts';
import { Item } from './inspect.tsx';
import { Section } from './sections.tsx';

/**
 * The components, as visual as the tokens above them (Patrick, October 10,
 * 2026): only what pages reuse, each drawn in its variants and states as tiles.
 * A tile is a picture, not a control; hover it for the code that draws it and
 * click it for the component's purpose, its use and the import, in the inspector.
 * The states are real: pressable's data-state draws hover, pressed and focus at
 * rest, with the same rules a pointer triggers.
 */

type State = 'rest' | 'hover' | 'pressed' | 'focus';
const STATES: { state: State; label: string; code: string }[] = [
  { state: 'rest', label: 'Rest', code: '.pressable' },
  { state: 'hover', label: 'Hover', code: '.pressable:hover' },
  { state: 'pressed', label: 'Pressed', code: '.pressable:active' },
  { state: 'focus', label: 'Keyboard focus', code: '.pressable:focus-visible' },
];
const LINK_CODE: Record<State, string> = { rest: '<Link art={<FileIcon />}>', hover: '.link:hover', pressed: '.link:active', focus: '.link:focus-visible' };
const forced = (state: State) => (state === 'rest' ? {} : { 'data-state': state });

export function ComponentSections() {
  return (
    <>
      <Section id={componentSectionId('States')}>
        <Group title="Pressable">
          {STATES.map(({ state, label, code }) => (
            <Tile key={state} name="Button" label={label} code={code}>
              <Button appearance="outline" size="regular" icon="download" label="Resume" {...forced(state)} />
              <IconButton icon="github" label="Code on GitHub" tooltip={false} {...forced(state)} />
            </Tile>
          ))}
        </Group>
        <Group title="Stretch">
          <Tile name="Button" label="Rest" code='<Button trailingIcon="external">'>
            <Button appearance="outline" icon="linkedin" trailingIcon="external" label="LinkedIn" />
          </Tile>
          <Tile name="Button" label="Hover or focus" code='<Button trailingIcon="external">'>
            <Button appearance="outline" icon="linkedin" trailingIcon="external" label="LinkedIn" data-state="hover" />
          </Tile>
        </Group>
      </Section>

      <Section id={componentSectionId('Controls')}>
        <Group title="Button">
          <Tile name="Button" label="Ghost · Compact" code="<Button>"><Button icon="download" label="Resume" /></Tile>
          <Tile name="Button" label="Ghost · Regular" code='<Button size="regular">'><Button size="regular" icon="download" label="Resume" /></Tile>
          <Tile name="Button" label="Outline · Compact" code='<Button appearance="outline">'><Button appearance="outline" icon="download" label="Resume" /></Tile>
          <Tile name="Button" label="Outline · Regular" code='<Button appearance="outline" size="regular">'><Button appearance="outline" size="regular" icon="download" label="Resume" /></Tile>
        </Group>
        <Group title="IconButton">
          <Tile name="IconButton" label="Default" code='<IconButton icon="github" label="Code on GitHub" />'>
            <IconButton icon="github" label="Code on GitHub" tooltip={false} />
            <IconButton icon="figma" label="Design file in Figma" tooltip={false} />
            <IconButton icon="pencil-ruler" label="Design system" tooltip={false} />
          </Tile>
        </Group>
        <Group title="DisplayControl">
          <Tile name="DisplayControl" label="Icon" code='<DisplayControl icon="sun">'><DisplayControl icon="sun" label="Theme example" /></Tile>
          <Tile name="DisplayControl" label="Text" code='<DisplayControl text="Aa">'><DisplayControl text="Aa" label="Typeface example" /></Tile>
        </Group>
        <Group title="Tooltip">
          <Tile name="Tooltip" label="On hover or keyboard focus" code="useTooltip()">
            <Tooltip label="Design system" inline />
          </Tile>
        </Group>
        <Group title="PlayerControls">
          <Tile name="PlayerControls" label="Demo hover" code="[data-player-host]:hover" surface="card">
            <div className="ds-player" data-player-host data-state="hover"><PlayerControls playing remaining={12} label="the example" onToggle={() => {}} /></div>
          </Tile>
          <Tile name="PlayerControls" label="Paused" code="<PlayerControls playing={false}>" surface="card">
            <div className="ds-player" data-player-host><PlayerControls playing={false} remaining={12} label="the paused example" onToggle={() => {}} /></div>
          </Tile>
          <Tile name="PlayerControls" label="Loading" code="<PlayerControlsLoading>" surface="card">
            <div className="ds-player"><PlayerControlsLoading seconds={12} phase="on" /></div>
          </Tile>
        </Group>
      </Section>

      <Section id={componentSectionId('Navigation')}>
        <Group title="Link">
          {STATES.map(({ state, label }) => (
            <Tile key={state} name="Link" label={label} code={LINK_CODE[state]}>
              <Link href="#components-navigation" art={<FileIcon />} label="Resume" {...forced(state)} />
            </Tile>
          ))}
        </Group>
        <Group title="Breadcrumbs">
          <Tile name="Breadcrumbs" label="Project page" code="<Breadcrumbs trail={[home]}>">
            <Breadcrumbs trail={[{ label: 'Home', href: '#components-navigation' }]} current="GummyGrab" />
          </Tile>
          <Tile name="Breadcrumbs" label="Archive project" code="<Breadcrumbs trail={[home, archive]}>">
            <Breadcrumbs trail={[{ label: 'Home', href: '#components-navigation' }, { label: 'Archive', href: '#components-navigation' }]} current="HPLA" />
          </Tile>
        </Group>
        <Group title="ProjectNavigationLink">
          <Tile name="ProjectNavigationLink" label="Previous" code='<ProjectNavigationLink direction="previous">'>
            <ProjectNavigationLink href="#components-navigation" label="Previous project" title="MBC" direction="previous" />
          </Tile>
          <Tile name="ProjectNavigationLink" label="Up" code="<ProjectNavigationLink up>">
            <ProjectNavigationLink href="#components-navigation" label="Back to" title="Archive" direction="next" up />
          </Tile>
        </Group>
      </Section>

      <Section id={componentSectionId('Icons')}>
        <Group layout="icons">
          {ICON_NAMES.map(name => (
            <Tile key={name} name="Icon" label={name} code={`<Icon name="${name}" />`} size="small">
              <Icon name={name} />
            </Tile>
          ))}
        </Group>
      </Section>
    </>
  );
}

/** A row of tiles under the component's name. Icons, the section's only group, goes without one. */
function Group({ title, layout, children }: { title?: string; layout?: 'icons'; children: ReactNode }) {
  return (
    <div className="ds-group">
      {title && <h3 className="type-label-md">{title}</h3>}
      <div className={cx('ds-ctiles', layout && `is-${layout}`)}>{children}</div>
    </div>
  );
}

/**
 * One variant or state as a picture: the live component, inert, on the page's
 * surface (or a card's, for what sits on a demo), and a label under it. The
 * whole tile is one button that inspects the component.
 */
function Tile({ name, label, code, surface = 'page', size, children }: { name: string; label: string; code: string; surface?: 'page' | 'card'; size?: 'small'; children: ReactNode }) {
  return (
    <div className={cx('ds-ctile', size && `is-${size}`)}>
      <div className="ds-ctile-visual" data-surface={surface} inert>{children}</div>
      <Item target={{ kind: 'component', name, variant: label, code }} label={`${name}, ${label}`} className="ds-ctile-hit">
        <span className="ds-tile-label ds-row-name type-label-sm">{label}</span>
      </Item>
    </div>
  );
}
