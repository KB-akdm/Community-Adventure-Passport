/**
 * PlaceImage.jsx - the destination's real photo from Cloudflare R2 (public/ folder, served by the
 * Worker) when one exists and we are online; otherwise the illustrated PlaceArt.
 */
import { useState } from 'react';
import PlaceArt from './PlaceArt';
import { publicImageUrl } from '../lib/photos';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export default function PlaceImage({ dest, className = '' }) {
  const [failed, setFailed] = useState(false);
  const online = useOnlineStatus();
  const url = publicImageUrl(dest.imageKey);
  if (!url || failed || !online) return <PlaceArt category={dest.category} className={className} />;
  return <img className={`art ${className}`} src={url} alt={dest.name} loading="lazy" onError={() => setFailed(true)} />;
}
