/**
 * Runtime TURN configuration loader.
 *
 * Fetches /turn.php (Cloudflare dynamic credentials) or /turn.json (static
 * fallback) at app startup. Without TURN, only same-NAT peers can connect;
 * cross-NAT (phone+laptop on different networks) needs a relay.
 */

export let TURN_SERVERS: RTCIceServer[] = [];

export async function loadTurnConfig(): Promise<void> {
  for (const url of ['/turn.php', '/turn.json']) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const data = (await res.json()) as unknown;
      if (Array.isArray(data) && data.length > 0) {
        TURN_SERVERS = data as RTCIceServer[];
        return;
      }
    } catch {
      // Try the next fallback
    }
  }
}
