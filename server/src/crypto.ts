import crypto from 'node:crypto';

export function getKeyFromBase64(base64Key: string): Buffer {
	const raw = Buffer.from(base64Key, 'base64');
	if (raw.length !== 32) {
		throw new Error('ENCRYPTION_KEY_BASE64 must be 32 bytes (base64 of 32 bytes)');
	}
	return raw;
}

export function encryptToBase64(plaintext: string, base64Key: string): string {
	const key = getKeyFromBase64(base64Key);
	const iv = crypto.randomBytes(12);
	const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
	const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
	const tag = cipher.getAuthTag();
	return `${iv.toString('base64')}.${ciphertext.toString('base64')}.${tag.toString('base64')}`;
}

export function decryptFromBase64(payload: string, base64Key: string): string {
	const key = getKeyFromBase64(base64Key);
	const [ivB64, cipherB64, tagB64] = payload.split('.');
	const iv = Buffer.from(ivB64, 'base64');
	const ciphertext = Buffer.from(cipherB64, 'base64');
	const tag = Buffer.from(tagB64, 'base64');
	const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
	decipher.setAuthTag(tag);
	const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
	return plaintext.toString('utf8');
}