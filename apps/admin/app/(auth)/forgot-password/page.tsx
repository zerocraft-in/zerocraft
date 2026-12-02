import type { Metadata } from 'next'
import ForgotPasswordForm from './Form'

export const metadata: Metadata = {
  title: { default: 'Forgot Password', template: '%s | Admin' },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
