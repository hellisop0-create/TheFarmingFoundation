import crypto from 'node:crypto';
type VercelRequest = { method?: string; body?: { url?: unknown } };
type VercelResponse = { status: (code: number) => VercelResponse; json: (data: unknown) => void };

function getPublicId(url: string): string | null {
  const marker = '/image/upload/';
  const index = url.indexOf(marker);
  if (index < 0) return null;
  let value = url.slice(index + marker.length).split('?')[0];
  value = value.replace(/^v\d+\//, '').replace(/\.[a-zA-Z0-9]+$/, '');
  return value || null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const publicId = getPublicId(typeof req.body?.url === 'string' ? req.body.url : '');
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!publicId || !cloudName || !apiKey || !apiSecret) return res.status(400).json({ error: 'Missing Cloudinary configuration or invalid image URL.' });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = crypto.createHash('sha1').update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`).digest('hex');
  const form = new URLSearchParams({ public_id: publicId, timestamp, api_key: apiKey, signature });
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, { method: 'POST', body: form });
  const data = await response.json();
  console.info('[Cloudinary delete]', { publicId, status: response.status, data });
  return res.status(response.ok ? 200 : 502).json(data);
}
