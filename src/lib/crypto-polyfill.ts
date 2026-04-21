/**
 * Minimal SubtleCrypto polyfill for insecure (HTTP) contexts.
 *
 * On HTTP, `crypto.subtle` is undefined. Trystero uses it for SHA-1 / SHA-256
 * hashing and AES-GCM encryption of signaling messages. This polyfill gives
 * Trystero just enough of a SubtleCrypto surface to run on HTTP so that local
 * testing works before you have HTTPS set up.
 *
 * IMPORTANT: this provides NO real security — HTTP is already plaintext.
 * Once you enable HTTPS, the browser-native crypto.subtle takes over and
 * this polyfill becomes dead code.
 */

import { sha1 } from '@noble/hashes/sha1';
import { sha256 } from '@noble/hashes/sha256';
import { gcm } from '@noble/ciphers/aes.js';

interface PolyfillKey {
  _raw: Uint8Array;
  algorithm: { name: string };
  type: 'secret';
  extractable: boolean;
  usages: string[];
}

function toUint8(input: BufferSource): Uint8Array {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}

function algoName(algo: AlgorithmIdentifier | Algorithm): string {
  if (typeof algo === 'string') return algo.toUpperCase();
  return algo.name.toUpperCase();
}

const polyfill: Partial<SubtleCrypto> = {
  async digest(algorithm, data) {
    const name = algoName(algorithm);
    const bytes = toUint8(data);
    if (name === 'SHA-1') return sha1(bytes).buffer as ArrayBuffer;
    if (name === 'SHA-256') return sha256(bytes).buffer as ArrayBuffer;
    throw new Error(`crypto-polyfill: unsupported digest ${name}`);
  },

  async importKey(format, keyData, algorithm, extractable, keyUsages) {
    if (format !== 'raw') throw new Error(`crypto-polyfill: unsupported format ${format}`);
    const name = algoName(algorithm as Algorithm);
    if (name !== 'AES-GCM') throw new Error(`crypto-polyfill: unsupported algorithm ${name}`);
    const raw = toUint8(keyData as BufferSource);
    const key: PolyfillKey = {
      _raw: raw,
      algorithm: { name: 'AES-GCM' },
      type: 'secret',
      extractable,
      usages: keyUsages as string[],
    };
    return key as unknown as CryptoKey;
  },

  async encrypt(algorithm, key, data) {
    const name = algoName(algorithm as Algorithm);
    if (name !== 'AES-GCM') throw new Error(`crypto-polyfill: unsupported encrypt ${name}`);
    const iv = toUint8((algorithm as AesGcmParams).iv as BufferSource);
    const pk = key as unknown as PolyfillKey;
    const cipher = gcm(pk._raw, iv);
    const ciphertext = cipher.encrypt(toUint8(data));
    return ciphertext.buffer as ArrayBuffer;
  },

  async decrypt(algorithm, key, data) {
    const name = algoName(algorithm as Algorithm);
    if (name !== 'AES-GCM') throw new Error(`crypto-polyfill: unsupported decrypt ${name}`);
    const iv = toUint8((algorithm as AesGcmParams).iv as BufferSource);
    const pk = key as unknown as PolyfillKey;
    const cipher = gcm(pk._raw, iv);
    const plaintext = cipher.decrypt(toUint8(data));
    return plaintext.buffer as ArrayBuffer;
  },
};

/**
 * Install the polyfill if `crypto.subtle` is unavailable (i.e. insecure HTTP).
 * Safe no-op in secure contexts — browser's native subtle wins.
 */
export function installCryptoSubtlePolyfill(): void {
  if (typeof globalThis.crypto === 'undefined') return;
  if (typeof globalThis.crypto.subtle !== 'undefined') return;
  try {
    Object.defineProperty(globalThis.crypto, 'subtle', {
      configurable: true,
      enumerable: false,
      value: polyfill as SubtleCrypto,
    });
    if (typeof console !== 'undefined') {
      console.warn('[PocketAvalon] Using crypto.subtle polyfill (HTTP context). Enable HTTPS for browser-native crypto.');
    }
  } catch {
    // Some engines forbid defining the property. Fall back to replacing
    // globalThis.crypto with a wrapper that includes our subtle.
    const wrapped: Crypto = {
      ...globalThis.crypto,
      subtle: polyfill as SubtleCrypto,
      getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto),
      randomUUID: globalThis.crypto.randomUUID?.bind(globalThis.crypto) ?? (() => '00000000-0000-4000-8000-000000000000'),
    };
    try {
      Object.defineProperty(globalThis, 'crypto', {
        configurable: true,
        enumerable: true,
        value: wrapped,
      });
    } catch {
      if (typeof console !== 'undefined') {
        console.error('[PocketAvalon] Could not install crypto.subtle polyfill. WebRTC will fail on HTTP.');
      }
    }
  }
}
