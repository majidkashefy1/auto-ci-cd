import { redirect } from 'next/navigation';
import { canManageEnvironments, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AuditPage(): Promise<React.JSX.Element> {
  const user = await getSession();
  if (!canManageEnvironments(user)) {
    redirect('/');
  }
  const entries = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  return (
    <>
      <h1>Audit log</h1>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Target</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.createdAt.toISOString().replace('T', ' ').slice(0, 19)}</td>
                <td>{entry.actor}</td>
                <td>{entry.action}</td>
                <td>{entry.target}</td>
              </tr>
            ))}
            {entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="muted">
                  No audit entries yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
