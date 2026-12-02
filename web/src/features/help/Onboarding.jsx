/** Onboarding.jsx - first-launch tour (skippable; replay from Help). */
import { useEffect, useState } from 'react';
import { useLocalState } from '../../hooks/useLocalState';

const STEPS = [
  ['Welcome, explorer! 🧭', 'Adventure Passport helps you Discover places, Track your visits and Engage with your community.'],
  ['Discover', 'Use Explore to search parks, museums, libraries, historic sites and trails. Filter by free, indoor or open today.'],
  ['Track', 'Open a place and stamp your passport with a date, stars, a note and an optional photo. Earn badges as you go.'],
  ['Engage', 'Join challenges, RSVP to events, suggest new places, and build reports. Tap the ? button any time for help.'],
];

export default function Onboarding() {
  const [seen, setSeen] = useLocalState('onboardingSeen', false);
  const [step, setStep] = useState(0);
  const [replay, setReplay] = useState(false);

  useEffect(() => {
    const h = () => { setStep(0); setReplay(true); };
    window.addEventListener('replay-tour', h);
    return () => window.removeEventListener('replay-tour', h);
  }, []);

  if (seen && !replay) return null;
  const last = step === STEPS.length - 1;
  const close = () => { setSeen(true); setReplay(false); };

  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="tour-title">
        <h2 id="tour-title">{STEPS[step][0]}</h2>
        <p>{STEPS[step][1]}</p>
        <p className="muted">Step {step + 1} of {STEPS.length}</p>
        <div className="row">
          <button className="btn ghost" onClick={close}>Skip</button>
          <button className="btn" autoFocus onClick={() => (last ? close() : setStep(step + 1))}>
            {last ? 'Start exploring' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
