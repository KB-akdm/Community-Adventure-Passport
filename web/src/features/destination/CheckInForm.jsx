/** CheckInForm.jsx - Track: validated check-in form (date, stars, note, optional photo). */
import { useState } from 'react';
import { addCheckIn, useCheckIns } from '../../hooks/useData';
import { useDestinations } from '../../hooks/useData';
import { earnedBadges } from '../../data/badges';
import { todayString } from '../../lib/schemas';
import { Field } from '../../components/UI';
import Confetti from '../../components/Confetti';

export default function CheckInForm({ destination }) {
  const { checkIns } = useCheckIns();
  const { destMap } = useDestinations();
  const [date, setDate] = useState(todayString());
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(null);

  async function submit(e) {
    e.preventDefault();
    const before = new Set(earnedBadges(checkIns, destMap).map((b) => b.id));
    const res = await addCheckIn({ destinationId: destination.id, visitDate: date, rating, notes }, photo);
    if (!res.ok) {
      setErrors(res.errors);
      setDone(null);
      return;
    }
    const after = earnedBadges([...checkIns, { destinationId: destination.id }], destMap);
    setDone({ newBadges: after.filter((b) => !before.has(b.id)) });
    setErrors({});
    setRating(0);
    setNotes('');
    setPhoto(null);
    e.target.reset();
  }

  return (
    <form className="card" onSubmit={submit} noValidate aria-labelledby="ci-title">
      <h2 id="ci-title">Stamp your passport</h2>
      {done && (
        <div className="stamp-pop" role="status">
          <Confetti />
          ✅ Stamped! {done.newBadges.map((b) => `${b.icon} New badge: ${b.name}!`).join(' ')}
        </div>
      )}
      <Field id="ci-date" label="Visit date" error={errors.visitDate}>
        <input id="ci-date" type="date" value={date} max={todayString()} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(errors.visitDate)} />
      </Field>
      <Field id="ci-rating" label="Rating" error={errors.rating}>
        <div id="ci-rating" role="radiogroup" aria-label="Rating, 1 to 5 stars" className="stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= rating ? 'star on' : 'star'} onClick={() => setRating(n)}>
              ★
            </button>
          ))}
        </div>
      </Field>
      <Field id="ci-notes" label="Journal note (optional)" error={errors.notes} hint={`${notes.length}/500`}>
        <textarea id="ci-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <Field id="ci-photo" label="Photo (optional, JPEG/PNG/WebP, up to 2 MB)" error={errors.photo}>
        <input id="ci-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files[0] ?? null)} />
      </Field>
      <button className="btn" type="submit">
        Stamp my passport
      </button>
    </form>
  );
}
