import { target } from '@portfolio/demo-engine/react';
import { Icon, type IconName } from './icons.tsx';
import { CLIENTS, type ClientRow, type ContactLine } from './sample.ts';

export type ClientListProps = {
  /** The row the pointer is over, by client id. */
  hover?: string;
};

const FILTERS: { label: string; icon: IconName }[] = [
  { label: 'Clinicians', icon: 'clinicians' },
  { label: 'Clients only', icon: 'users' },
  { label: 'Insurance payer', icon: 'shield' },
  { label: 'Last name', icon: 'sortAlpha' },
];

/**
 * Active clients: search, filters and the table. 1144 × 900, the Figma
 * "Clients List Content Area".
 */
export function ClientList({ hover }: ClientListProps) {
  return (
    <div className="spr-page spr-clients">
      <h1 className="spr-clients-title">Active clients</h1>
      <span className="spr-clients-count">83 total</span>
      <div className="spr-clients-toolbar">
        <span className="spr-search">
          <span className="spr-search-key"><Icon name="searchSm" size={14} /></span>
          Search
        </span>
        {FILTERS.map(filter => (
          <span key={filter.label} className="spr-button">
            <Icon name={filter.icon} size={14} />{filter.label}<Icon name="caretDown" size={12} className="spr-caret" />
          </span>
        ))}
        <span className="spr-button spr-button-primary spr-clients-new" {...target('clients-new')}><Icon name="plusSm" size={14} />New</span>
      </div>
      <div className="spr-table">
        <div className="spr-table-head">
          <span>Name</span><span>Type</span><span>Contact info</span><span>Relationships</span><span>Manage</span>
        </div>
        {CLIENTS.map(client => <Row key={client.id} client={client} hover={hover === client.id} />)}
      </div>
    </div>
  );
}

function Row({ client, hover }: { client: ClientRow; hover: boolean }) {
  const tall = client.contact.length > 1 || client.relationships.length > 1;
  return (
    <div className={['spr-table-row', tall && 'is-tall', hover && 'is-hover'].filter(Boolean).join(' ')}>
      <span className="spr-table-name" {...target(`client-${client.id}`)}>{client.name}</span>
      <span><span className="spr-type-chip">{client.type}</span></span>
      <span className="spr-table-lines">{client.contact.map(line => <Contact key={line.label} line={line} />)}</span>
      <span className="spr-table-lines">{client.relationships.map(line => <span key={line}>{linked(line)}</span>)}</span>
      <span className="spr-table-manage"><Icon name="dots" size={14} /></span>
    </div>
  );
}

function Contact({ line }: { line: ContactLine }) {
  return (
    <span className="spr-contact">
      <span className="spr-contact-label">{line.label}</span>
      {'email' in line ? (
        <>{line.email}<Icon name="email" size={12} className="spr-yes" /></>
      ) : (
        <>
          {line.phone}
          {line.texts ? <Icon name="text" size={12} className="spr-yes" /> : <Icon name="textOff" size={14} className="spr-no" />}
          {line.calls ? <Icon name="phone" size={14} className="spr-yes" /> : <Icon name="phoneOff" size={14} className="spr-no" />}
        </>
      )}
    </span>
  );
}

/** "Parent of [Liam]" → text with the bracketed name as a link. */
function linked(line: string) {
  const match = /^(.*)\[(.+)\](.*)$/.exec(line);
  if (!match) return line;
  return <>{match[1]}<span className="spr-link">{match[2]}</span>{match[3]}</>;
}
