/**
 * PlaceArt.jsx - real category photographs with original SVG illustrations as offline fallbacks.
 */
import { useState } from 'react';
import { categoryById } from '../data/categories';

const SKY = {
  park: ['#9be7ff', '#e8ffd9'],
  museum: ['#d9c2ff', '#ffe3f1'],
  library: ['#a9d0ff', '#fff0d1'],
  historic_site: ['#ffd29b', '#fff1d6'],
  trail: ['#ffb88a', '#ffeaa8'],
  attraction: ['#ff9ec7', '#ffe2a0'],
};

/** Scene shapes for each category (drawn in a 400x200 box). */
function Shapes({ category }) {
  switch (category) {
    case 'park':
      return (
        <>
          <circle cx="330" cy="50" r="28" fill="#ffd84d" />
          <path d="M0 150 Q100 110 200 140 T400 130 V200 H0Z" fill="#7bd36b" />
          <path d="M0 175 Q120 150 250 170 T400 165 V200 H0Z" fill="#4fb85a" />
          {[60, 140, 290].map((x, i) => (
            <g key={x} transform={`translate(${x} ${i === 1 ? 95 : 85})`}>
              <rect x="-5" y="40" width="10" height="35" fill="#8a5a2b" />
              <circle cx="0" cy="25" r="30" fill="#2f9e4f" />
              <circle cx="-16" cy="38" r="20" fill="#3cb95f" />
              <circle cx="16" cy="38" r="20" fill="#3cb95f" />
            </g>
          ))}
          <ellipse cx="220" cy="185" rx="50" ry="8" fill="#6ec8ff" opacity=".8" />
        </>
      );
    case 'museum':
      return (
        <>
          <rect y="165" width="400" height="35" fill="#cdb8e8" />
          <polygon points="90,70 200,25 310,70" fill="#8f6fc9" />
          <rect x="95" y="70" width="210" height="12" fill="#b9a0e6" />
          {[115, 150, 185, 220, 255, 280].map((x) => (
            <rect key={x} x={x} y="82" width="14" height="78" rx="3" fill="#fff" stroke="#c9b6ec" />
          ))}
          <rect x="85" y="160" width="230" height="12" fill="#a68bd8" />
          <circle cx="200" cy="55" r="9" fill="#ffe27a" />
          <circle cx="60" cy="40" r="18" fill="#fff" opacity=".7" />
          <circle cx="350" cy="55" r="14" fill="#fff" opacity=".7" />
        </>
      );
    case 'library':
      return (
        <>
          <rect y="165" width="400" height="35" fill="#e9cf9d" />
          <rect x="70" y="40" width="260" height="125" rx="6" fill="#fff7e6" stroke="#d9b779" strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            ['#e5484d', '#3b82f6', '#22a06b', '#f5a524', '#8b5cf6', '#ec4899', '#14b8a6', '#ef6c00'].map((c, i) => (
              <rect key={`${r}-${i}`} x={85 + i * 30} y={52 + r * 38 + (i % 3) * 3} width="22" height={30 - (i % 3) * 3} rx="2" fill={c} />
            )),
          )}
          <circle cx="360" cy="45" r="22" fill="#ffe27a" />
        </>
      );
    case 'historic_site':
      return (
        <>
          <circle cx="60" cy="50" r="26" fill="#ffe08a" />
          <path d="M0 160 Q100 140 200 155 T400 150 V200 H0Z" fill="#c9a36b" />
          <rect x="150" y="55" width="100" height="110" fill="#b5573b" />
          <polygon points="140,58 200,15 260,58" fill="#7a3322" />
          <rect x="185" y="115" width="30" height="50" rx="14" fill="#4a1f14" />
          <rect x="165" y="75" width="18" height="24" rx="8" fill="#ffe08a" />
          <rect x="217" y="75" width="18" height="24" rx="8" fill="#ffe08a" />
          <circle cx="300" cy="105" r="30" fill="#8a5a2b" />
          <path d="M300 75 L330 105 L300 135 L270 105Z" fill="#a8703a" opacity=".6" />
        </>
      );
    case 'trail':
      return (
        <>
          <circle cx="320" cy="55" r="30" fill="#fff3a0" />
          <polygon points="0,170 110,60 210,170" fill="#7b6bb5" />
          <polygon points="130,170 250,40 400,170" fill="#5b4b9a" />
          <polygon points="225,70 250,40 275,70 262,66 250,76 238,66" fill="#fff" />
          <path d="M0 200 V170 H400 V200Z" fill="#4fa05a" />
          <path d="M170 200 Q210 180 190 168 Q175 160 215 150" stroke="#f3d9a4" strokeWidth="14" fill="none" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <rect y="170" width="400" height="30" fill="#7bd36b" />
          <circle cx="200" cy="95" r="62" fill="none" stroke="#fff" strokeWidth="5" />
          {[0, 45, 90, 135].map((a) => (
            <line key={a} x1="200" y1="95" x2={200 + 62 * Math.cos((a * Math.PI) / 180)} y2={95 + 62 * Math.sin((a * Math.PI) / 180)} stroke="#fff" strokeWidth="3" />
          ))}
          {[0, 60, 120, 180, 240, 300].map((a, i) => (
            <circle key={a} cx={200 + 62 * Math.cos((a * Math.PI) / 180)} cy={95 + 62 * Math.sin((a * Math.PI) / 180)} r="10" fill={['#ff5d73', '#ffd84d', '#4dd0e1', '#a78bfa', '#7bd36b', '#ff9f43'][i]} />
          ))}
          <polygon points="200,95 160,172 240,172" fill="none" stroke="#fff" strokeWidth="4" />
          <g transform="translate(60 60)">
            <ellipse cx="0" cy="0" rx="22" ry="28" fill="#ff5d73" />
            <rect x="-8" y="30" width="16" height="12" fill="#8a5a2b" />
          </g>
        </>
      );
  }
}

/**
 * @param {{category:string,className?:string,label?:string}} props
 */
export default function PlaceArt({ category, className = '', label }) {
  const [failed, setFailed] = useState(false);
  const photo = `/images/${SKY[category] ? category : 'attraction'}.jpg`;
  if (!failed) {
    return (
      <img
        className={`art ${className}`}
        src={photo}
        alt={label ?? `${categoryById[category]?.label ?? 'Place'} photograph`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  const [top, bottom] = SKY[category] ?? SKY.attraction;
  const id = `sky-${category}`;
  return (
    <svg className={`art ${className}`} viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label ?? `${categoryById[category]?.label ?? 'Place'} illustration`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill={`url(#${id})`} />
      <Shapes category={category} />
    </svg>
  );
}
