import {
  createPrivateKey,
  createPublicKey,
  sign,
  verify,
  type KeyObject,
} from 'node:crypto';

/** DER prefix of a PKCS#8 Ed25519 private key; the 32-byte seed follows. */
const PKCS8_ED25519_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');

export interface Keyring {
  readonly currentKeyId: string;
  /** Base64 SPKI DER public key for a key id, or null when unknown. */
  publicKeyFor(keyId: string): string | null;
  sign(data: Buffer): string;
  verify(keyId: string, data: Buffer, signature: string): boolean;
}

/**
 * Holds the issuer's Ed25519 key. The private key never leaves this object.
 * Rotation: deploy a new key id with a new seed, and keep verifying older credentials
 * by registering the retired public keys in `retiredPublicKeys` (key id -> base64 SPKI).
 */
export function createKeyring(
  seedBase64: string,
  keyId: string,
  retiredPublicKeys: Record<string, string> = {},
): Keyring {
  const seed = Buffer.from(seedBase64, 'base64');
  if (seed.length !== 32) throw new Error('Ed25519 seed must be 32 bytes');
  const privateKey = createPrivateKey({
    key: Buffer.concat([PKCS8_ED25519_PREFIX, seed]),
    format: 'der',
    type: 'pkcs8',
  });
  const currentPublic = createPublicKey(privateKey);
  const spki = (k: KeyObject) => k.export({ format: 'der', type: 'spki' }).toString('base64');

  const publicKeys = new Map<string, string>(Object.entries(retiredPublicKeys));
  publicKeys.set(keyId, spki(currentPublic));

  return {
    currentKeyId: keyId,
    publicKeyFor: (id) => publicKeys.get(id) ?? null,
    sign: (data) => sign(null, data, privateKey).toString('base64url'),
    verify(id, data, signature) {
      const pub = publicKeys.get(id);
      if (!pub) return false;
      try {
        const key = createPublicKey({ key: Buffer.from(pub, 'base64'), format: 'der', type: 'spki' });
        return verify(null, data, key, Buffer.from(signature, 'base64url'));
      } catch {
        return false;
      }
    },
  };
}
