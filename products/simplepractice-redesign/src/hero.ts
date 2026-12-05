// Minimal entry for scenes that only render the shell and calendar (spr-hero),
// avoiding Inbox, ClientList, ClientProfile, Menus and their stylesheets.
import '@portfolio/demo-engine/look.css';
import './colors.css';
import './base.css';
import './shell.css';
import './calendar.css';
import './motion.css';

export { AppShell, DEFAULT_APPEARANCE, type AppShellProps, type Appearance } from './AppShell.tsx';
export { ENTER_SECONDS, RISE_SECONDS, STEP_SECONDS } from './arrival.ts';
export { Calendar, eventX, EVENT_WIDTH, type CalendarProps } from './Calendar.tsx';
export { Entering, SidebarView } from './Entering.tsx';
export { Icon, type IconName } from './icons.tsx';
export { WEEK, WEEKS, type Week } from './sample.ts';
