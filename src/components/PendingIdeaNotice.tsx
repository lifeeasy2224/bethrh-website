import { useEffect, useState } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import {
  PENDING_NOTICE_EVENT, readPendingIdeaNotice, clearPendingIdeaNotice,
} from '../lib/pendingIdea';

// Says so when the idea a person validated before signing up could not be added to their
// account (the plan's idea limit, or a save that failed), instead of dropping it silently.
// The message is parked in sessionStorage by restorePendingIdea, which runs just before a
// redirect, so it is shown on whatever page the person lands on.
export default function PendingIdeaNotice() {
  const [message, setMessage] = useState<string | null>(() => readPendingIdeaNotice());

  useEffect(() => {
    const onNotice = () => setMessage(readPendingIdeaNotice());
    window.addEventListener(PENDING_NOTICE_EVENT, onNotice);
    return () => window.removeEventListener(PENDING_NOTICE_EVENT, onNotice);
  }, []);

  const close = () => { clearPendingIdeaNotice(); setMessage(null); };

  return (
    <Snackbar
      open={!!message}
      onClose={(_, reason) => { if (reason !== 'clickaway') close(); }}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      sx={{ maxWidth: 560 }}
    >
      <Alert severity="warning" variant="filled" onClose={close} sx={{ width: '100%', alignItems: 'center' }}>
        {message}
      </Alert>
    </Snackbar>
  );
}
