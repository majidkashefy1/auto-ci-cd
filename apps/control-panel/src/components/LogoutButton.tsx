'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LogoutButton(): React.JSX.Element {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const logout = async (): Promise<void> => {
    setBusy(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <button type="button" className="secondary" onClick={() => void logout()} disabled={busy}>
      {busy ? '…' : 'Log out'}
    </button>
  );
}
