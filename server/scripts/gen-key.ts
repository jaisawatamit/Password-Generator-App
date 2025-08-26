import crypto from 'node:crypto';

const key = crypto.randomBytes(32);
console.log(key.toString('base64'));