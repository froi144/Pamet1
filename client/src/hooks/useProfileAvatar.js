import { useEffect, useState } from 'react';
import apiClient from '../api/client';

/**
 * Fetches the logged-in user's profile photo (if they've uploaded one) and
 * resolves it to a short-lived signed URL. Used in every dashboard header
 * (member, trustee, treasurer, secretary, pro) so the header avatar shows
 * the real uploaded photo instead of always falling back to a generic icon.
 *
 * @param {string} routePrefix - e.g. '/member', '/trustee', '/pro'
 * @returns {string|null} the signed avatar URL, or null if none is set yet
 */
export function useProfileAvatar(routePrefix) {
  const [avatarUrl, setAvatarUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { data: profile } = await apiClient.get(`${routePrefix}/profile`);
        if (!profile?.avatar_path) {
          if (!cancelled) setAvatarUrl(null);
          return;
        }
        const { data: signed } = await apiClient.get(
          `${routePrefix}/documents/signed-url?path=${encodeURIComponent(profile.avatar_path)}`
        );
        if (!cancelled) setAvatarUrl(signed.url);
      } catch (err) {
        if (!cancelled) setAvatarUrl(null);
      }
    }

    load();

    // The legacy Profile page (shared-profile.js / member.js) dispatches this
    // event right after a successful avatar upload, so the header updates
    // immediately without needing a full page refresh.
    window.addEventListener('pamet:avatar-updated', load);

    return () => {
      cancelled = true;
      window.removeEventListener('pamet:avatar-updated', load);
    };
  }, [routePrefix]);

  return avatarUrl;
}
