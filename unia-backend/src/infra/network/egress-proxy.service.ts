import { createServer, request as httpRequest, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { connect, type AddressInfo, type Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { TargetPolicy } from '@/infra/network/target-policy.service';

const HOP_HEADERS = ['proxy-connection', 'proxy-authorization'];

// Every browser connection goes through here. It resolves the name itself and dials that exact address,
// so redirects, page resources and names that change their DNS answer cannot reach a private network.
@Injectable()
export class EgressProxy implements OnModuleDestroy {
  private server: Server | null = null;
  private starting: Promise<string> | null = null;
  private readonly sockets = new Set<Duplex>();

  constructor(private readonly policy: TargetPolicy) {}

  url(): Promise<string> {
    this.starting ??= new Promise((resolve, reject) => {
      const server = createServer((req, res) => void this.forward(req, res));
      server.on('connect', (req, socket, head) => void this.tunnel(req, socket, head));
      server.on('upgrade', (_req, socket) => socket.destroy()); // Chromium tunnels WebSockets with CONNECT
      server.on('connection', (socket) => this.track(socket));
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`));
      this.server = server;
    });
    return this.starting;
  }

  onModuleDestroy(): void {
    this.server?.close();
    for (const socket of this.sockets) socket.destroy();
  }

  private track(socket: Duplex): void {
    this.sockets.add(socket);
    socket.on('error', () => socket.destroy());
    socket.on('close', () => this.sockets.delete(socket));
  }

  private async tunnel(req: IncomingMessage, client: Duplex, head: Buffer): Promise<void> {
    client.on('error', () => client.destroy());
    try {
      const target = new URL(`http://${req.url}`);
      const address = await this.policy.resolve(target.hostname);
      const upstream: Socket = connect({ host: address, port: Number(target.port || 80) }, () => {
        client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        if (head.length > 0) upstream.write(head);
        upstream.pipe(client).pipe(upstream);
      });
      this.track(upstream);
      upstream.on('close', () => client.destroy());
      client.on('close', () => upstream.destroy());
    } catch {
      client.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    }
  }

  private async forward(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const target = new URL(req.url ?? '');
      if (target.protocol !== 'http:') throw new Error('unsupported');
      const address = await this.policy.resolve(target.hostname);
      const headers = { ...req.headers, host: target.host };
      for (const name of HOP_HEADERS) delete headers[name as keyof typeof headers];
      const upstream = httpRequest(
        { host: address, port: target.port || 80, method: req.method, path: target.pathname + target.search, headers },
        (response) => {
          res.writeHead(response.statusCode ?? 502, response.headers);
          response.on('error', () => res.destroy());
          response.pipe(res);
        },
      );
      upstream.on('error', () => (res.headersSent ? res.destroy() : res.writeHead(502).end()));
      res.on('close', () => upstream.destroy());
      req.pipe(upstream);
    } catch {
      res.writeHead(403).end('Blocked by UniA');
    }
  }
}
