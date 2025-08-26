export async function decryptFromBase64(payload, base64Key) {
	const [ivB64, cipherB64, tagB64] = payload.split('.');
	const iv = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0));
	const ciphertext = Uint8Array.from(atob(cipherB64), c => c.charCodeAt(0));
	const tag = Uint8Array.from(atob(tagB64), c => c.charCodeAt(0));
	const combined = new Uint8Array(ciphertext.length + tag.length);
	combined.set(ciphertext);
	combined.set(tag, ciphertext.length);
	const keyRaw = Uint8Array.from(atob(base64Key), c => c.charCodeAt(0));
	if (keyRaw.length !== 32) throw new Error('Bad key length');
	const key = await crypto.subtle.importKey('raw', keyRaw, { name: 'AES-GCM' }, false, ['decrypt']);
	const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, combined);
	const decoder = new TextDecoder();
	return decoder.decode(plainBuf);
}