'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from './supabase/client';
import { listForms } from './data';

/*
 * Open demo database: no row-level security, so the app never needs a users row, role or organisation.
 * Any signed-in Google user can use everything. org_id comes from NEXT_PUBLIC_DEMO_ORG_ID when set, else it stays null.
 */
const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const router = useRouter();
  const [state, setState] = useState({ status: 'loading' });
  const [forms, setForms] = useState([]);
  const [formsError, setFormsError] = useState(null);

  const reloadForms = useCallback(async () => {
    try {
      setForms(await listForms());
      setFormsError(null);
    } catch (e) {
      setFormsError(e.message);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = getSupabase();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user) { router.replace('/login'); return; }
      const authUser = auth.user;
      const meta = authUser.user_metadata || {};
      const identity = { email: authUser.email, avatar: meta.avatar_url || meta.picture || null, fullName: meta.full_name || meta.name || authUser.email };

      if (cancelled) return;
      setState({
        status: 'ready',
        identity,
        ctx: { userId: authUser.id, name: identity.fullName, orgId: process.env.NEXT_PUBLIC_DEMO_ORG_ID || null, orgName: null },
      });
      reloadForms();
    })();
    return () => { cancelled = true; };
  }, [router, reloadForms]);

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    router.replace('/login');
    router.refresh();
  }, [router]);

  const value = useMemo(() => ({ ...state, forms, formsError, reloadForms, signOut }), [state, forms, formsError, reloadForms, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
