import express from 'express';
import cors from 'cors';
import { initStorageDirectories } from '../backend/config/config.ts';
import jobsRouter from '../backend/routes/jobs.ts';
import audioRouter from '../backend/routes/audio.ts';
import queueRouter from '../backend/routes/queue.ts';
import settingsRouter from '../backend/routes/settings.ts';
import logsRouter from '../backend/routes/logs.ts';
import { mcpProtocolRouter, mcpOAuthRouter, mcpDashboardRouter } from '../backend/routes/mcp.ts';
import { mcpService } from '../backend/services/mcpService.ts';

try {
  initStorageDirectories();
} catch {}

const app = express();
app.set('trust proxy', true);

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Session-Token',
    'X-Client-Id',
    'x-client-id',
    'client-id',
    'Mcp-Session-Id',
    'mcp-protocol-version',
    'X-MCP-Client-Id',
    'X-MCP-Client-Secret',
    'x-api-key',
  ],
  exposedHeaders: ['Mcp-Session-Id', 'WWW-Authenticate'],
}));

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use((req, _res, next) => {
  if (typeof req.body === 'string' && req.body.trim().startsWith('{')) {
    try {
      req.body = JSON.parse(req.body);
    } catch {}
  }
  next();
});

app.use('/api/jobs', jobsRouter);
app.use('/api/audio', audioRouter);
app.use('/api/queue', queueRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/logs', logsRouter);
app.use('/api/mcp-admin', mcpDashboardRouter);
app.use('/api/mcp', mcpProtocolRouter);
app.use('/mcp', mcpProtocolRouter);
app.use('/', mcpOAuthRouter);

app.get('/', (req, res) => {
  const rawHost = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'fahvoiceforge-mcp.vercel.app';
  const host = rawHost.split(',')[0].trim();
  const origin = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? `http://${host}` : `https://${host}`;
  res.json({
    service: 'FahVoiceForge MCP HTTPS Server',
    status: 'online',
    protocol: 'HTTPS',
    storageMode: mcpService.getStorageMode(),
    mcpEndpoint: `${origin}/mcp`,
    workspaceEndpointPattern: `${origin}/mcp/w/<app_unique_id>`,
    oauthDiscovery: `${origin}/.well-known/oauth-authorization-server`,
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'FahVoiceForge MCP HTTPS Serverless',
    storageMode: mcpService.getStorageMode(),
    timestamp: Date.now(),
    httpsRequired: true,
  });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(err?.status || 500).json({
    success: false,
    error: err?.message || 'Internal Server Error',
  });
});

if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`[FahVoiceForge MCP] Listening on http://0.0.0.0:${port}`);
  });
}

export default app;
