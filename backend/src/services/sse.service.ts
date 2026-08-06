import { Response } from 'express';
import { logger } from '../config/logger';

export interface SseClient {
  userId: string;
  res: Response;
  connectedAt: Date;
}

export interface SseEvent {
  type: 'document:processing' | 'document:ready' | 'document:failed' | 'ping';
  payload: Record<string, unknown>;
}

/**
 * Server-Sent Events manager.
 * Maintains a registry of connected clients and broadcasts typed events.
 *
 * Usage:
 *   1. Client opens GET /api/events (with Authorization header)
 *   2. Server keeps connection open, flushing events as they happen
 *   3. On document status change, call sseService.sendToUser(userId, event)
 */
export class SseService {
  // Map of userId → array of open SSE connections (multi-tab support)
  private clients = new Map<string, SseClient[]>();

  /**
   * Register a new SSE connection for a user.
   */
  addClient(userId: string, res: Response): void {
    // SSE headers
    res.writeHead(200, {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection':    'keep-alive',
      'X-Accel-Buffering': 'no', // disable nginx buffering
    });
    res.flushHeaders();

    // Send an immediate ping so the client knows the connection is live
    this.writeEvent(res, { type: 'ping', payload: { ts: Date.now() } });

    const client: SseClient = { userId, res, connectedAt: new Date() };
    const existing = this.clients.get(userId) ?? [];
    this.clients.set(userId, [...existing, client]);

    logger.info(`[SSE] Client connected: ${userId} (total: ${this.totalConnections()})`);
  }

  /**
   * Remove a client when the connection closes.
   */
  removeClient(userId: string, res: Response): void {
    const clients = this.clients.get(userId) ?? [];
    const remaining = clients.filter((c) => c.res !== res);

    if (remaining.length === 0) {
      this.clients.delete(userId);
    } else {
      this.clients.set(userId, remaining);
    }

    logger.info(`[SSE] Client disconnected: ${userId} (remaining: ${remaining.length})`);
  }

  /**
   * Send an event to ALL connections belonging to a specific user.
   */
  sendToUser(userId: string, event: SseEvent): void {
    const clients = this.clients.get(userId) ?? [];
    if (clients.length === 0) return;

    clients.forEach((client) => {
      try {
        this.writeEvent(client.res, event);
      } catch (err) {
        logger.warn(`[SSE] Failed to send to ${userId}`, { err });
      }
    });

    logger.debug(`[SSE] Sent "${event.type}" to ${userId} (${clients.length} connections)`);
  }

  /**
   * Broadcast an event to every connected user (e.g. system announcements).
   */
  broadcast(event: SseEvent): void {
    let sent = 0;
    this.clients.forEach((clients) => {
      clients.forEach((client) => {
        try {
          this.writeEvent(client.res, event);
          sent++;
        } catch {
          // ignore stale connections
        }
      });
    });
    logger.debug(`[SSE] Broadcast "${event.type}" to ${sent} connections`);
  }

  /**
   * Periodically ping all clients to keep connections alive through proxies.
   * Call this on a 30-second interval.
   */
  startHeartbeat(intervalMs = 30_000): NodeJS.Timeout {
    return setInterval(() => {
      this.broadcast({ type: 'ping', payload: { ts: Date.now() } });
    }, intervalMs);
  }

  totalConnections(): number {
    let total = 0;
    this.clients.forEach((clients) => { total += clients.length; });
    return total;
  }

  // ── Private helpers ────────────────────────────────────────────────────
  private writeEvent(res: Response, event: SseEvent): void {
    res.write(`event: ${event.type}\n`);
    res.write(`data: ${JSON.stringify(event.payload)}\n\n`);
    // Flush immediately — important for nginx/load-balancer setups
    if (typeof (res as unknown as { flush?: () => void }).flush === 'function') {
      (res as unknown as { flush: () => void }).flush();
    }
  }
}

export const sseService = new SseService();
