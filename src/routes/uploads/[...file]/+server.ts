import fs from 'node:fs/promises';
import path from 'node:path';
import type { RequestHandler } from './$types';

const MIME_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.json': 'application/json',
  '.csv': 'text/csv'
};

export const GET: RequestHandler = async ({ params }) => {
  if (!params.file) {
    return new Response('Bad Request: file parameter is required', { status: 400 });
  }

  // Prevent path traversal attack (e.g. ../../etc/passwd)
  const safeFileName = path.basename(params.file);
  const filePath = path.resolve(process.cwd(), 'uploads', safeFileName);

  try {
    const fileBuffer = await fs.readFile(filePath);
    const fileExtension = path.extname(safeFileName).toLowerCase();
    const contentType = MIME_TYPES[fileExtension] || 'application/octet-stream';

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
        'Content-Disposition': `inline; filename="${safeFileName}"`
      }
    });
  } catch {
    return new Response('File Not Found', { status: 404 });
  }
};
