'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Alert, Button } from 'antd';
import BrandLogo from '../../shared/brand/BrandLogo';
import { Icon } from '../../shared/icons';
import { getSupabase } from '../../lib/supabase/client';

function LoginCard() {
  const failed = useSearchParams().get('error');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(failed ? 'Google sign-in did not finish. Try again.' : null);

  const signIn = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await getSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="ws-center__card">
      <BrandLogo size={32} />
      <h1 className="ws-page-title ws-center__title">Sign in</h1>
      <p className="ws-td">Design forms and keep the records that go with them. Use your Google account to continue.</p>
      {error && <Alert type="error" showIcon message={error} />}
      <Button type="primary" size="large" block loading={busy} onClick={signIn} icon={<Icon name="user" size={16} />}>
        Continue with Google
      </Button>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="ws-center">
      <Suspense fallback={null}><LoginCard /></Suspense>
    </div>
  );
}