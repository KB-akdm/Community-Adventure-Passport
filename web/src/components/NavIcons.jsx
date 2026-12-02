/**
 * NavIcons.jsx - original two-tone line icons for the navigation, plus the logo mark.
 * Each icon uses `currentColor` for the outline and `--pop` for a colored accent.
 */
const base = { width: 26, height: 26, viewBox: '0 0 32 32', fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' };

const icons = {
  home: (
    <>
      <path d="M5 15 16 5l11 10" stroke="currentColor" />
      <path d="M8 13v13h16V13" stroke="currentColor" />
      <path d="M13 26v-7a3 3 0 0 1 6 0v7" stroke="currentColor" />
      <path d="M22 7V4h4v7" stroke="var(--pop)" />
    </>
  ),
  explore: (
    <>
      <circle cx="16" cy="16" r="11" stroke="currentColor" />
      <path d="m20.5 11.5-3 7-6 2 3-7z" stroke="var(--pop)" fill="var(--pop)" fillOpacity=".25" />
      <circle cx="16" cy="16" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  passport: (
    <>
      <rect x="6" y="3.5" width="20" height="25" rx="3" stroke="currentColor" />
      <circle cx="16" cy="14" r="5" stroke="var(--pop)" />
      <path d="M16 10.5v7M12.5 14h7" stroke="var(--pop)" strokeWidth="1.4" />
      <path d="M11 23h10" stroke="currentColor" />
    </>
  ),
  community: (
    <>
      <circle cx="10" cy="11" r="3.5" stroke="currentColor" />
      <circle cx="22" cy="11" r="3.5" stroke="currentColor" />
      <path d="M3.5 25c.5-4 3-6 6.5-6s6 2 6.5 6M15.5 25c.5-4 3-6 6.5-6s6 2 6.5 6" stroke="currentColor" />
      <path d="M16 6.5c1.6-2.2 4.6-.6 3.2 1.6L16 11l-3.2-2.9C11.400 5.900 14.400 4.300 16 6.500z" stroke="var(--pop)" fill="var(--pop)" fillOpacity=".3" />
    </>
  ),
  reports: (
    <>
      <path d="M5 27h22" stroke="currentColor" />
      <rect x="7" y="16" width="4.5" height="11" rx="1" stroke="currentColor" />
      <rect x="14" y="10" width="4.5" height="17" rx="1" stroke="var(--pop)" fill="var(--pop)" fillOpacity=".25" />
      <rect x="21" y="19" width="4.5" height="8" rx="1" stroke="currentColor" />
      <path d="m7 9 5-3 5 3 8-5" stroke="currentColor" />
    </>
  ),
  help: (
    <>
      <circle cx="16" cy="16" r="11" stroke="currentColor" />
      <circle cx="16" cy="16" r="4.5" stroke="var(--pop)" />
      <path d="m8.2 8.2 4.600 4.600M23.800 8.200l-4.600 4.600M8.200 23.800l4.600-4.600M23.800 23.800l-4.600-4.600" stroke="currentColor" />
    </>
  ),
  settings: (
    <>
      <path d="M5 9h22M5 16h22M5 23h22" stroke="currentColor" />
      <circle cx="11" cy="9" r="3" fill="var(--bg)" stroke="var(--pop)" />
      <circle cx="21" cy="16" r="3" fill="var(--bg)" stroke="var(--pop)" />
      <circle cx="13" cy="23" r="3" fill="var(--bg)" stroke="var(--pop)" />
    </>
  ),
};

/** @param {{name: keyof typeof icons}} props */
export function NavIcon({ name }) {
  return <svg {...base}>{icons[name]}</svg>;
}

/** Round compass-passport logo mark. */
export function Logo() {
  return (
    <svg width="38" height="38" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#82927b" />
          <stop offset="1" stopColor="#b58b4c" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="#fff" />
      <circle cx="24" cy="24" r="22" fill="none" stroke="url(#logo-g)" strokeWidth="3" />
      <circle cx="24" cy="24" r="16" fill="none" stroke="#294b39" strokeWidth="1.5" strokeDasharray="2 3.500" />
      <path d="M24 9l5 15-5 15-5-15z" fill="#294b39" />
      <path d="M24 9l5 15h-10z" fill="url(#logo-g)" />
      <circle cx="24" cy="24" r="2.500" fill="#fff" />
    </svg>
  );
}
