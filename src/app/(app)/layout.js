'use client';

import { SessionProvider } from '../../lib/session';
import AppShell from '../../components/AppShell';

export default function AppLayout({ children }) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}