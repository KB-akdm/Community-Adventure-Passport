/** PageHeader.jsx - colorful banner at the top of each page; also carries the "why this matters" text. */
import { NavIcon } from './NavIcons';

/**
 * @param {{icon:string,title:string,pillar?:string,children?:import('react').ReactNode,tone?:string}} props
 * tone is one of: teal, gold, rose, violet, green, orange
 */
export default function PageHeader({ icon, title, pillar, tone = 'teal', children }) {
  return (
    <header className={`pagehead tone-${tone}`}>
      <span className="pagehead-icon" aria-hidden="true">
        <NavIcon name={icon} />
      </span>
      <div>
        <h1>{title}</h1>
        {children && (
          <p>
            {pillar && <strong className="pillar-tag">{pillar}</strong>} {children}
          </p>
        )}
      </div>
      <i className="blob b1" aria-hidden="true" />
      <i className="blob b2" aria-hidden="true" />
    </header>
  );
}
