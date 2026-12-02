import { archive, flags, photos, projects, slopTools } from '@portfolio/content';
import type { AfterHoursRoomId, AfterHoursRoomProps } from '@portfolio/ui';

/** The rooms that are open, in shelf order. The Slop machine waits on its flag. */
export const ROOMS: AfterHoursRoomProps['rooms'] = [
  { id: 'archive', name: 'Archive', href: '/archive', meta: `${archive.length} projects` },
  ...(flags.slopMachine ? [{ id: 'side-projects' as const, name: 'Slop machine', href: '/side-projects', meta: `${slopTools.length} tools` }] : []),
  { id: 'photos', name: 'Photos', href: '/photos', meta: `${photos.length} photos` },
];

/** Which room a path belongs to, if any. */
export function roomOf(pathname: string): AfterHoursRoomId | undefined {
  return ROOMS.find(room => pathname === room.href || pathname.startsWith(`${room.href}/`))?.id;
}

/**
 * The last project in home page order, where "Back to All work" ends the work.
 * After hours waits below it too, so the room follows whichever project is last.
 */
const LAST_PROJECT = `/work/${projects.at(-1)?.slug ?? ''}`;

/** Whether After hours sits below this page: home, the last project, and each room's own page. */
export function hasRoomBelow(pathname: string): boolean {
  const path = pathname.replace(/(.)\/$/, '$1');
  return flags.afterHours && (path === '/' || path === LAST_PROJECT || roomOf(path) !== undefined);
}
