import { Icon } from '../Icon/Icon.tsx';
import './experience-indicator.css';

/** Private to ExperienceRow: the decorative chevron. The row's trigger owns focus and the action. */
export function ExperienceIndicator({ expanded }: { expanded: boolean }) {
  return (
    <span className="experience-indicator" aria-hidden="true">
      <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
    </span>
  );
}
