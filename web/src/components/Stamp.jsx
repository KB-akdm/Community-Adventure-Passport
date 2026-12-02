/** Stamp.jsx - round ink stamp (SVG) shown on the passport for visited places. */
import { categoryById } from '../data/categories';

export default function Stamp({ dest, date, visited }) {
  const cat = categoryById[dest.category];
  const color = visited ? cat.color : '#9aa5a1';
  const path = `stamp-${dest.id}`;
  const name = dest.name.length > 22 ? `${dest.name.slice(0, 21)}…` : dest.name;
  return (
    <svg className={visited ? 'ink got' : 'ink'} viewBox="0 0 120 120" role="img" aria-label={`${dest.name}: ${visited ? 'stamped' : 'not visited yet'}`}>
      <defs>
        <path id={path} d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
      </defs>
      <circle cx="60" cy="60" r="55" fill="none" stroke={color} strokeWidth="4" strokeDasharray={visited ? '0' : '6 5'} />
      <circle cx="60" cy="60" r="36" fill="none" stroke={color} strokeWidth="1.5" />
      <text fontSize="10.5" fontWeight="700" fill={color} letterSpacing="1.2">
        <textPath href={`#${path}`} startOffset="0">
          {name.toUpperCase()} ★ {visited ? (date ?? 'VISITED') : 'NOT YET'} ★
        </textPath>
      </text>
      <text x="60" y="73" textAnchor="middle" fontSize="34">
        {visited ? cat.icon : '❔'}
      </text>
    </svg>
  );
}
