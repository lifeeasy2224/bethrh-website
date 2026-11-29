import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { restorePendingIdea } from '../lib/pendingIdea';

// A founder who validated an idea while logged out may arrive on the home page ("/") already
// signed in, for example after confirming the email on another device (the confirmation link
// can land on the site's home page) or by opening bethra.co in a new tab. Login and onboarding
// already restore the idea, but neither runs for that visit, so the idea would sit unclaimed
// until it expired. Run the same restore here. It claims the stash before creating the idea,
// so login or onboarding cannot create it a second time.
export default function PendingIdeaBridge() {
  const { user, profile } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current || pathname !== '/' || !user || profile?.role !== 'founder') return;
    ran.current = true;
    void (async () => {
      const id = await restorePendingIdea(user.id);
      // Same landing as login and onboarding. A founder who has not finished onboarding is
      // sent on to /onboarding by the route guard, and the idea already exists by then.
      if (id) navigate('/journey/canvas', { replace: true });
    })();
  }, [user, profile, pathname, navigate]);

  return null;
}
