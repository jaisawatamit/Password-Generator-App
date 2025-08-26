import crypto from 'crypto';

const BASE64 = 'base64';

export function getEncryptionKey(): Buffer {
	const base64Key = process.env.ENCRYPTION_KEY_BASE64;
	if (!base64Key) {
		throw new Error('ENCRYPTION_KEY_BASE64 is not set');
	}
	const key = Buffer.from(base64Key, BASE64);
	if (key.length !== 32) {
		throw new Error('ENCRYPTION_KEY_BASE64 must decode to 32 bytes (AES-256)');
	}
	return key;
}

export function encryptObject(obj: unknown) {
	const key = getEncryptionKey();
	const iv = crypto.randomBytes(12); // recommended 96-bit IV for GCM
	const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
	const plaintext = Buffer.from(JSON.stringify(obj), 'utf8');
	const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
	const authTag = cipher.getAuthTag();
	const ctWithTag = Buffer.concat([ciphertext, authTag]);
	return {
		ivB64: iv.toString(BASE64),
		ctB64: ctWithTag.toString(BASE64),
		alg: 'AES-256-GCM',
		tagLength: 128
	};
}