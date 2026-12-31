import crypto from 'node:crypto';

type VercelRequest = {
  method?: string;
  body?: string | { url?: unknown; imageUrl?: unknown; secure_url?: unknown };
};

type VercelResponse = {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
};

function parseBody(body: VercelRequest['body']): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return body as Record<string, unknown>;
}

function getPublicId(rawUrl: string, expectedCloudName: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.hostname !== 'res.cloudinary.com') return null;

  const parts = parsed.pathname.split('/').filter(Boolean);
  // [cloudName, resourceType, 'upload', ...transforms/version, ...publicId]
  const [urlCloudName, resourceType, deliveryType, ...rest] = parts;
  if (!urlCloudName || resourceType !== 'image' || deliveryType !== 'upload' || !rest.length) {
    return null;
  }
  if (urlCloudName !== expectedCloudName) return null;

  const versionIdx = rest.findIndex((seg) => /^v\d+$/.test(seg));
  const idParts = versionIdx >= 0 ? rest.slice(versionIdx + 1) : rest;
  if (!idParts.length) return null;

  idParts[idParts.length - 1] = idParts[idParts.length - 1].replace(/\.[^/.]+$/, '');
  const publicId = idParts.join('/');
  return publicId || null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME || '';
  const apiKey = process.env.CLOUDINARY_API_KEY || '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET || '';

  const missingEnv = [
    !cloudName && 'CLOUDINARY_CLOUD_NAME',
    !apiKey && 'CLOUDINARY_API_KEY',
    !apiSecret && 'CLOUDINARY_API_SECRET',
  ].filter(Boolean);

  if (missingEnv.length > 0) {
    return res.status(500).json({
      error: 'Missing Cloudinary server configuration.',
      missingEnv,
    });
  }

  const body = parseBody(req.body);
  const rawUrl =
    typeof body.url === 'string'
      ? body.url
      : typeof body.imageUrl === 'string'
        ? body.imageUrl
        : typeof body.secure_url === 'string'
          ? body.secure_url
          : '';

  const publicId = getPublicId(rawUrl.trim(), cloudName);
  if (!publicId) {
    return res.status(400).json({
      error: 'Invalid Cloudinary image URL or cloud name mismatch.',
      expectedCloudName: cloudName,
    });
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const form = new URLSearchParams({
    public_id: publicId,
    timestamp,
    api_key: apiKey,
    signature,
  });

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
      { method: 'POST', body: form }
    );
    const data = await response.json();
    console.info('[Cloudinary delete]', { publicId, status: response.status, data });
    return res.status(response.ok ? 200 : 502).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Cloudinary delete request failed';
    return res.status(502).json({ error: message });
  }
}