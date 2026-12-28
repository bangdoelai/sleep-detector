import http from 'node:http';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { attachWebSocketServer } from './ws/wsServer.js';

const app = createApp();
const server = http.createServer(app);
attachWebSocketServer(server);

server.listen(env.port, () => {
  console.log(`Deteksi Ngantuk server listening on http://localhost:${env.port}`);
});
