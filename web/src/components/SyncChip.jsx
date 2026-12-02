/** SyncChip - shows online/offline state and how many changes are waiting to sync. */
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePendingCount } from '../hooks/useData';
import { useAuth } from '../hooks/useAuth';

export default function SyncChip() {
  const online = useOnlineStatus();
  const pending = usePendingCount();
  const { cloudEnabled, user } = useAuth();

  let text;
  if (!online) text = `Offline · ${pending} change${pending === 1 ? '' : 's'} waiting`;
  else if (!cloudEnabled || !user) text = 'Online · Saved on this device';
  else if (pending) text = `Syncing… ${pending} left`;
  else text = 'Online · Synced';

  return (
    <span className={`chip ${online ? 'chip-on' : 'chip-off'}`} role="status" aria-live="polite">
      ● {text}
    </span>
  );
}
