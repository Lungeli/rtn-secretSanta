// Pure client-side helpers: derangement shuffle, exclusion handling, token encode/decode.

const XOR_KEY = "s4nta-2xmas-k3y";

function randInt(max) {
  // Unbiased random integer in [0, max)
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Check whether `giver` may give to `receiver`.
 * exclusions: { [name]: string[] } — names the key cannot be matched with.
 * Exclusions are treated symmetrically only if the caller adds both directions.
 */
export function isAllowed(giver, receiver, exclusions = {}) {
  if (giver === receiver) return false;
  return !(exclusions[giver] || []).includes(receiver);
}

/**
 * Returns { [giver]: receiver } forming a derangement that respects exclusions,
 * or null if none exists. Randomized backtracking, so every valid assignment is reachable.
 */
export function generatePairings(names, exclusions = {}) {
  const n = names.length;
  if (n < 2) return null;
  const order = shuffle(names);
  const used = new Set();
  const result = {};
  let steps = 0;

  function solve(i) {
    if (i === n) return true;
    if (++steps > 200000) return false;
    const giver = order[i];
    for (const r of shuffle(names)) {
      if (used.has(r) || !isAllowed(giver, r, exclusions)) continue;
      used.add(r);
      result[giver] = r;
      if (solve(i + 1)) return true;
      used.delete(r);
      delete result[giver];
    }
    return false;
  }

  return solve(0) ? result : null;
}

// ---- Encoding: JSON -> UTF-8 -> XOR -> URL-safe Base64 ----

function xor(bytes) {
  const key = new TextEncoder().encode(XOR_KEY);
  return bytes.map((b, i) => b ^ key[i % key.length]);
}

function toBase64Url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function encodePayload(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return toBase64Url(xor(bytes));
}

export function decodePayload(token) {
  try {
    const bytes = xor(fromBase64Url(token));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data.giver !== "string" || typeof data.receiver !== "string") return null;
    return data;
  } catch {
    return null;
  }
}

/** Build a reveal URL; the token lives in the hash fragment so servers never see it. */
export function buildRevealUrl(origin, payload) {
  return `${origin}/reveal#s=${encodePayload(payload)}`;
}

/** Extract and decode the token from a location.hash string like "#s=abc". */
export function decodeFromHash(hash) {
  const m = /[#&]s=([^&]+)/.exec(hash || "");
  return m ? decodePayload(m[1]) : null;
}
