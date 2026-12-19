export { COOKIE_NAME, SESSION_TTL_MS } from "@shared/const";

/** Navigate to the application's own email/password sign-in page. */
export const startLogin = () => {
  const next = window.location.pathname + window.location.search;
  window.location.href = `/connexion?next=${encodeURIComponent(next)}`;
};
