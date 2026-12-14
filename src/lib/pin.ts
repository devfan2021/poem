export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(pin);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // 非 HTTPS 环境的降级方案，仅用于家庭内部防误触
  let hash = 0;
  for (const byte of data) hash = (hash * 31 + byte) >>> 0;
  return `weak:${hash.toString(16)}`;
}
