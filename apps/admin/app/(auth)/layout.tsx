import type { ReactNode } from 'react';

export const metadata = {
  title: { default: 'Sign in', template: '%s | Admin' },
};

export default function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
