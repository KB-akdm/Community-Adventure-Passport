/** Confetti.jsx - short celebratory burst (pure CSS, respects reduced motion). */
const COLORS = ['#ff5d73', '#ffd84d', '#4dd0e1', '#a78bfa', '#7bd36b', '#ff9f43'];

export default function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 97) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 9) * 0.07}s`,
            transform: `rotate(${i * 40}deg)`,
          }}
        />
      ))}
    </div>
  );
}
