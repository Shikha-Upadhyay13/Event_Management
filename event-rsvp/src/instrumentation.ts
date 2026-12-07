/**
 * Optional Sentry bootstrap. Left as a no-op so local/free runs do not pull
 * @sentry/nextjs → OpenTelemetry optional peers through Turbopack.
 *
 * To enable later: set SENTRY_DSN and restore dynamic imports of
 * ../sentry.server.config and ../sentry.edge.config (plus install OTEL peers).
 */
export async function register() {
  return;
}
