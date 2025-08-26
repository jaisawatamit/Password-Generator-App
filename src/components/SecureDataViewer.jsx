import React, { useEffect, useState } from 'react'

async function importRsaPublicKey(pem) {
  const pemHeader = '-----BEGIN PUBLIC KEY-----'
  const pemFooter = '-----END PUBLIC KEY-----'
  const pemContents = pem.substring(pem.indexOf(pemHeader) + pemHeader.length, pem.indexOf(pemFooter)).replace(/\s+/g, '')
  const binaryDerString = atob(pemContents)
  const binaryDer = new Uint8Array(binaryDerString.length)
  for (let i = 0; i < binaryDerString.length; i++) binaryDer[i] = binaryDerString.charCodeAt(i)
  return await window.crypto.subtle.importKey(
    'spki',
    binaryDer,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  )
}

async function rsaEncrypt(publicKey, dataBytes) {
  const enc = await window.crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, dataBytes)
  return new Uint8Array(enc)
}

async function generateAesKeyBytes() {
  const key = await window.crypto.getRandomValues(new Uint8Array(32))
  return key
}

async function decryptAesGcm(keyBytes, ivB64, ctB64) {
  const iv = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0))
  const ct = Uint8Array.from(atob(ctB64), c => c.charCodeAt(0))
  const authTag = ct.slice(ct.length - 16)
  const ciphertext = ct.slice(0, ct.length - 16)
  const cryptoKey = await window.crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  const decrypted = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv, tagLength: 128 }, cryptoKey, (() => { const buf = new Uint8Array(ciphertext.length + authTag.length); buf.set(ciphertext); buf.set(authTag, ciphertext.length); return buf })())
  const dec = new TextDecoder()
  return JSON.parse(dec.decode(decrypted))
}

export default function SecureDataViewer() {
  const [state, setState] = useState({ loading: false, error: '', data: null })

  useEffect(() => {
    let stopped = false
    async function run() {
      try {
        setState(s => ({ ...s, loading: true, error: '' }))
        const pem = await fetch('/api/public-key').then(r => r.text())
        const publicKey = await importRsaPublicKey(pem)
        const aesKeyBytes = await generateAesKeyBytes()
        const encryptedKey = await rsaEncrypt(publicKey, aesKeyBytes)
        const encKeyB64 = btoa(String.fromCharCode(...encryptedKey))
        const sessionRes = await fetch('/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ encryptedKey: encKeyB64 }) }).then(r => r.json())
        if (!sessionRes.sessionId) throw new Error('Failed to init session')
        const { sessionId } = sessionRes
        const encPayload = await fetch('/api/records?db=sql', { headers: { 'x-session-id': sessionId } }).then(r => r.json())
        const data = await decryptAesGcm(aesKeyBytes, encPayload.iv, encPayload.ciphertext)
        if (!stopped) setState({ loading: false, error: '', data })
      } catch (e) {
        if (!stopped) setState({ loading: false, error: String(e), data: null })
      }
    }
    run()
    return () => { stopped = true }
  }, [])

  if (state.loading) return <div className="p-4 text-white">Loading secure data...</div>
  if (state.error) return <div className="p-4 text-red-200">Error: {state.error}</div>
  if (!state.data) return <div className="p-4 text-white">No data</div>

  return (
    <div className="p-4 text-white">
      <h2 className="text-2xl mb-2">Secure Records</h2>
      <div className="text-sm opacity-80 mb-3">Count: {state.data.count}</div>
      <div className="grid gap-2">
        {state.data.records.map((r, idx) => (
          <pre key={idx} className="bg-white/10 p-3 rounded-md overflow-auto">{JSON.stringify(r.data, null, 2)}</pre>
        ))}
      </div>
    </div>
  )
}