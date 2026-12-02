import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: { default: 'Forbidden', template: '%s | Admin' },
}

export default function ForbiddenPage() {
  return (
    <main className="auth-root">
      <div className="auth-card">
        <div className="auth-logo" />
        <h1 className="auth-heading">Forbidden</h1>
        <p className="auth-subheading">
          You do not have permission to view this page. If you believe this is
          a mistake, ask an administrator to grant you access.
        </p>
      </div>
    </main>
  );
}
