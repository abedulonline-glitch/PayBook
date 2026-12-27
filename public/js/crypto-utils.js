// Shared PBKDF2 PIN hashing — single source of truth
export async function hashPin(pin, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" },
    keyMaterial, 256
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export function generateSalt() {
  return crypto.randomUUID();
}

export async function verifyPin(pin, salt, expectedHash) {
  return (await hashPin(pin, salt)) === expectedHash;
}
