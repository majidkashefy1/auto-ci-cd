import type { Metadata } from 'next';
import React from 'react';
import { getSession } from '@/lib/auth';
import LogoutButton from '@/components/LogoutButton';
import './globals.css';

export const metadata: Metadata = {
  title: 'auto-ci-cd deploy panel',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const user = await getSession();
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <span className="brand">🚀 auto-ci-cd</span>
          {user ? (
            <nav>
              <a href="/">Overview</a>
              <a href="/deployments">Deployments</a>
              <a href="/environments">Environments</a>
              <a href="/rollouts">Rollouts</a>
              {user.role === 'admin' ? <a href="/audit">Audit</a> : null}
              <span className="user">
                {user.name} · {user.role}
              </span>
              <LogoutButton />
            </nav>
          ) : null}
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
