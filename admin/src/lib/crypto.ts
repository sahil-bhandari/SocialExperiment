import type { EncryptedVaultRecord, VaultPayload } from "../types";

const PBKDF2_ITERATIONS = 210000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToB64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function deriveVaultKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function createEncryptedVault(
  passphrase: string,
  payload: VaultPayload
): Promise<{ record: EncryptedVaultRecord; key: CryptoKey; salt: Uint8Array<ArrayBuffer> }> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const key = await deriveVaultKey(passphrase, salt, PBKDF2_ITERATIONS);

  const plaintext = encoder.encode(JSON.stringify(payload));
  const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);

  return {
    key,
    salt,
    record: {
      version: 1,
      saltB64: bytesToB64(salt),
      ivB64: bytesToB64(iv),
      cipherB64: bytesToB64(new Uint8Array(cipherBuffer)),
      iterations: PBKDF2_ITERATIONS,
      updatedAt: new Date().toISOString()
    }
  };
}

export async function encryptWithKey(
  key: CryptoKey,
  salt: Uint8Array<ArrayBuffer>,
  payload: VaultPayload,
  iterations = PBKDF2_ITERATIONS
): Promise<EncryptedVaultRecord> {
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const plaintext = encoder.encode(JSON.stringify(payload));
  const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);

  return {
    version: 1,
    saltB64: bytesToB64(salt),
    ivB64: bytesToB64(iv),
    cipherB64: bytesToB64(new Uint8Array(cipherBuffer)),
    iterations,
    updatedAt: new Date().toISOString()
  };
}

export async function unlockEncryptedVault(
  passphrase: string,
  record: EncryptedVaultRecord
): Promise<{ payload: VaultPayload; key: CryptoKey; salt: Uint8Array<ArrayBuffer> }> {
  const salt = b64ToBytes(record.saltB64);
  const iv = b64ToBytes(record.ivB64);
  const cipher = b64ToBytes(record.cipherB64);
  const key = await deriveVaultKey(passphrase, salt, record.iterations || PBKDF2_ITERATIONS);

  const plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
  const parsed = JSON.parse(decoder.decode(plainBuffer)) as VaultPayload;
  return { payload: parsed, key, salt };
}
