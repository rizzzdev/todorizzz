import type { RequestHandler } from './$types';
import { container } from '$lib/container';
import fs from 'node:fs/promises';
import path from 'node:path';

export const GET: RequestHandler = async () => {
  const startTime = performance.now();
  let dbStatus = 'disconnected';
  let dbLatencyMs = -1;

  try {
    const dbPingStart = performance.now();
    await container.taskService.findMany({ limit: 1 });
    dbLatencyMs = Math.round((performance.now() - dbPingStart) * 100) / 100;
    dbStatus = 'connected';
  } catch (error: unknown) {
    dbStatus = 'error: ' + (error instanceof Error ? error.message : String(error));
  }

  // Cek direktori upload
  let storageStatus = 'ok';
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  try {
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.access(uploadsDir);
  } catch {
    storageStatus = 'inaccessible';
  }

  // Konsumsi RAM di Bun / Node
  const memoryUsage = process.memoryUsage();
  const heapUsedMB = Math.round((memoryUsage.heapUsed / 1024 / 1024) * 100) / 100;
  const heapTotalMB = Math.round((memoryUsage.heapTotal / 1024 / 1024) * 100) / 100;
  const rssMB = Math.round((memoryUsage.rss / 1024 / 1024) * 100) / 100;

  const totalCheckDurationMs = Math.round((performance.now() - startTime) * 100) / 100;

  const healthData = {
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    runtime: 'Bun 1.4+',
    dbLatencyMs,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    checkDurationMs: totalCheckDurationMs,
    database: {
      status: dbStatus,
      latencyMs: dbLatencyMs
    },
    storage: {
      uploadsDir: storageStatus,
      path: uploadsDir
    },
    memory: {
      heapUsedMB,
      heapTotalMB,
      rssMB
    },
    runtimeDetails: {
      version: process.version,
      platform: process.platform
    }
  };

  return new Response(JSON.stringify(healthData, null, 2), {
    status: dbStatus === 'connected' ? 200 : 503,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    }
  });
};
