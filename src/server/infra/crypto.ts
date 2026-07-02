/**
 * Secret protection at rest.
 *
 * API keys (e.g. the user's Gemini key) are encrypted with AES-256-GCM before being
 * written to SQLite, so a leaked database file never exposes a usable key. The key is
 * derived from a machine-local secret (env override or a generated per-install key file
 * stored outside the DB), so the ciphertext is not portable to another machine.
 *
 * This is deliberately dependency-free (Node's built-in crypto) and never logs secrets.
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { config } from "../config";

const ALGO = "aes-256-gcm";
const KEY_FILE = path.join(config.paths.dataDir, ".mmis.key");

/** Load or lazily create the per-install master key (32 bytes). */
function getMasterKey(): Buffer {
  if (process.env.MMIS_MASTER_KEY && process.env.MMIS_MASTER_KEY.length >= 32) {
    return crypto.createHash("sha256").update(process.env.MMIS_MASTER_KEY).digest();
  }
  try {
    if (fs.existsSync(KEY_FILE)) {
      const raw = fs.readFileSync(KEY_FILE);
      if (raw.length >= 32) return raw.subarray(0, 32);
    }
  } catch {
    /* fall through to regenerate */
  }
  const key = crypto.randomBytes(32);
  try {
    fs.writeFileSync(KEY_FILE, key, { mode: 0o600 });
  } catch {
    // If we cannot persist the key file, fall back to a process-stable derived key so
    // encryption still works within the session (better than storing plaintext).
    return crypto.createHash("sha256").update(config.paths.dataDir + "mmis").digest();
  }
  return key;
}

const masterKey = getMasterKey();

/** Encrypt a UTF-8 string; returns "iv:tag:ciphertext" base64 triplet. */
export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, masterKey, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

/** Decrypt a value produced by {@link encryptSecret}. Throws if tampered/invalid. */
export function decryptSecret(payload: string): string {
  const [ivB64, tagB64, dataB64] = payload.split(":");
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Malformed secret payload");
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const data = Buffer.from(dataB64, "base64");
  const decipher = crypto.createDecipheriv(ALGO, masterKey, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

/** Stable short hash for cache keys / dedup ids (non-cryptographic use ok). */
export function shortHash(input: string): string {
  return crypto.createHash("sha1").update(input).digest("hex").slice(0, 16);
}
