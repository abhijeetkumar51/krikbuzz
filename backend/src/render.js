// Render assigns the public hostname when it creates the service.
process.env.CORS_ORIGIN ||= process.env.RENDER_EXTERNAL_URL || '';
process.env.SERVE_FRONTEND = '1';
await import('./server.js');
