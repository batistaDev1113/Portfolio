import { Analytics as VercelAnalytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

// These scripts require Vercel's runtime endpoints. Keeping them off local hosts
// prevents 404s and lets speed-insights measure actual deployed visitor metrics.
export default function ObservabilityBoundary() {
  if (!process.env.VERCEL) return null;

  return (
    <>
      <VercelAnalytics />
      <SpeedInsights />
    </>
  );
}
