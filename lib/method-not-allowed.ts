/**
 * Rejection response for a POST-only API's explicit unsupported-method
 * handlers. Keeping these handlers outside the real POST path guarantees that
 * a crawler's GET or HEAD cannot invoke provider side effects.
 */
export function postOnlyMethodNotAllowed(): Response {
  return new Response(null, {
    status: 405,
    headers: { Allow: 'POST' },
  });
}
