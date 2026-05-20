import { Navigate } from 'react-router-dom';

/** Legacy token links redirect to the email-based forgot password flow. */
export function ResetPasswordPage() {
  return <Navigate to="/forgot-password" replace />;
}
