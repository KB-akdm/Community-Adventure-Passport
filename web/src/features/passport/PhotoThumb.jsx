/**
 * PhotoThumb - shows a check-in photo. Uses the copy cached in IndexedDB (works offline);
 * if this device does not have it yet, downloads it through the Worker once and caches it.
 */
import { useEffect, useState } from 'react';
import { db } from '../../lib/db';
import { fetchPhoto, photosEnabled } from '../../lib/photos';

export default function PhotoThumb({ checkIn }) {
  const [url, setUrl] = useState(null);
  const { id, photoKey } = checkIn;

  useEffect(() => {
    let objectUrl;
    let cancelled = false;
    (async () => {
      let photo = await db.photos.get(id);
      if (!photo && photoKey && photosEnabled && navigator.onLine) {
        try {
          const blob = await fetchPhoto(photoKey);
          photo = { checkInId: id, blob };
          await db.photos.put(photo);
        } catch {
          /* not available right now; try again next visit */
        }
      }
      if (photo && !cancelled) {
        objectUrl = URL.createObjectURL(photo.blob);
        setUrl(objectUrl);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, photoKey]);

  return url ? <img className="thumb" src={url} alt="Your photo from this visit" /> : null;
}
