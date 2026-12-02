import type { CSSProperties } from 'react';
import { cx, target } from '@portfolio/demo-engine/react';
import { ArrowUpRightIcon, BeerIcon, BuildingIcon, CarIcon, FootprintsIcon, MenuIcon, SteakIcon, TrainIcon } from './icons.tsx';

export type Act = { icon: 'walk' | 'drive' | 'menu'; label: string; value?: string };
export type Place = { icon: 'building' | 'train'; title: string; room?: string; text: string; acts: readonly Act[] };
export type Row = { time: string; what: string; who?: string; sub?: string; jump?: string; brk?: boolean };
export type Moment = { time: string; tagline: string; icon: 'beer' | 'steak'; title: string; text: string; acts: readonly Act[] };
export type Day = { id: string; color: 'sky' | 'mint' | 'sun' | 'coral'; kicker: string; title: string; place?: Place; rows?: readonly Row[]; moment?: Moment };

const ACT_ICON = { walk: FootprintsIcon, drive: CarIcon, menu: MenuIcon } as const;
const PLACE_ICON = { building: BuildingIcon, train: TrainIcon } as const;
const MOMENT_ICON = { beer: BeerIcon, steak: SteakIcon } as const;

function Acts({ acts }: { acts: readonly Act[] }) {
  return (
    <div className="os-acts">
      {acts.map(a => {
        const Icon = ACT_ICON[a.icon];
        return (
          <span key={a.label} className="os-act">
            <Icon />
            <span className="os-act-label">{a.label}</span>
            {a.value ? <span className="os-v">{a.value}</span> : null}
            <ArrowUpRightIcon />
          </span>
        );
      })}
    </div>
  );
}

/** The itinerary's section pills, sticky under the cover. Targets: `nav:<label>`. */
export function GuideNav({ items, current, style }: { items: readonly string[]; current?: string; style?: CSSProperties }) {
  return (
    <div className="os-nav" style={style}>
      {items.map(item => (item === '|' ? <span key="sep" className="os-sep" /> : (
        <span key={item} {...target(`nav:${item}`, 'pointingHand')} className={cx('os-pill-nav', current === item && 'os-on')}>{item}</span>
      )))}
    </div>
  );
}

/**
 * One day of the itinerary: its heading, the place for the day with its
 * directions, the schedule with a Now tag on what's happening, and the
 * evening. `now` is the index of the row tagged Now.
 */
export function GuideDay({ day, now }: { day: Day; now?: number }) {
  const PlaceIcon = day.place ? PLACE_ICON[day.place.icon] : null;
  const MomentIcon = day.moment ? MOMENT_ICON[day.moment.icon] : null;
  return (
    <section className={`os-daysec os-c-${day.color}`}>
      <div className="os-dayhead"><span className="os-kicker">{day.kicker}</span><h2>{day.title}</h2></div>
      {day.place && PlaceIcon ? (
        <div className="os-placecard">
          <h3><PlaceIcon /><span>{day.place.title}</span>{day.place.room ? <span className="os-room">{day.place.room}</span> : null}</h3>
          <p>{day.place.text}</p>
          <Acts acts={day.place.acts} />
        </div>
      ) : null}
      {day.rows ? (
        <div className="os-tl">
          {day.rows.map((r, i) => (
            <div key={r.time + r.what} className={cx('os-row', r.brk && 'os-brk', now === i && 'os-now')}>
              <time>{r.time}</time>
              <span className="os-w">{r.what}</span>
              {r.who ? <span className="os-who">{r.who}</span> : <span />}
              {r.sub ? <span className="os-sub">{r.sub}</span> : null}
              {r.jump ? <span className="os-jump">{r.jump} ↓</span> : null}
            </div>
          ))}
        </div>
      ) : null}
      {day.moment && MomentIcon ? (
        <div className="os-moment">
          <div className="os-top"><time>{day.moment.time}</time><span className="os-tagline">{day.moment.tagline}</span></div>
          <h3><MomentIcon />{day.moment.title}</h3>
          <p>{day.moment.text}</p>
          <Acts acts={day.moment.acts} />
        </div>
      ) : null}
    </section>
  );
}
