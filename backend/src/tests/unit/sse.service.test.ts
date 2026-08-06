import { SseService } from '../../services/sse.service';
import { Response } from 'express';

// Mock Express Response
function mockResponse(): jest.Mocked<Pick<Response, 'writeHead' | 'write' | 'flushHeaders'>> & { data: string[] } {
  const data: string[] = [];
  return {
    data,
    writeHead: jest.fn(),
    flushHeaders: jest.fn(),
    write: jest.fn((chunk: string) => { data.push(chunk); return true; }),
  };
}

describe('SseService', () => {
  let service: SseService;

  beforeEach(() => {
    service = new SseService();
  });

  describe('addClient', () => {
    it('should send SSE headers on connection', () => {
      const res = mockResponse();
      service.addClient('user-1', res as unknown as Response);
      expect(res.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({
        'Content-Type': 'text/event-stream',
      }));
    });

    it('should immediately send a ping event on connect', () => {
      const res = mockResponse();
      service.addClient('user-1', res as unknown as Response);
      const written = res.data.join('');
      expect(written).toContain('event: ping');
    });

    it('should increment totalConnections', () => {
      const res1 = mockResponse();
      const res2 = mockResponse();
      service.addClient('user-1', res1 as unknown as Response);
      service.addClient('user-1', res2 as unknown as Response);
      expect(service.totalConnections()).toBe(2);
    });

    it('should support multi-tab — multiple connections per user', () => {
      const res1 = mockResponse();
      const res2 = mockResponse();
      service.addClient('user-1', res1 as unknown as Response);
      service.addClient('user-1', res2 as unknown as Response);
      expect(service.totalConnections()).toBe(2);
    });
  });

  describe('removeClient', () => {
    it('should decrement totalConnections', () => {
      const res = mockResponse();
      service.addClient('user-1', res as unknown as Response);
      expect(service.totalConnections()).toBe(1);
      service.removeClient('user-1', res as unknown as Response);
      expect(service.totalConnections()).toBe(0);
    });

    it('should not throw when removing a non-existent client', () => {
      const res = mockResponse();
      expect(() => service.removeClient('ghost', res as unknown as Response)).not.toThrow();
    });

    it('should only remove the specific response, not all connections for user', () => {
      const res1 = mockResponse();
      const res2 = mockResponse();
      service.addClient('user-1', res1 as unknown as Response);
      service.addClient('user-1', res2 as unknown as Response);
      service.removeClient('user-1', res1 as unknown as Response);
      expect(service.totalConnections()).toBe(1);
    });
  });

  describe('sendToUser', () => {
    it('should write the event type and JSON payload', () => {
      const res = mockResponse();
      service.addClient('user-1', res as unknown as Response);
      res.data.length = 0; // clear the ping

      service.sendToUser('user-1', {
        type: 'document:ready',
        payload: { documentId: 'doc-123', progress: 100 },
      });

      const written = res.data.join('');
      expect(written).toContain('event: document:ready');
      expect(written).toContain('"documentId":"doc-123"');
      expect(written).toContain('"progress":100');
    });

    it('should not throw when user has no connections', () => {
      expect(() =>
        service.sendToUser('unknown-user', {
          type: 'ping',
          payload: { ts: Date.now() },
        })
      ).not.toThrow();
    });

    it('should send to all connections for a user', () => {
      const res1 = mockResponse();
      const res2 = mockResponse();
      service.addClient('user-1', res1 as unknown as Response);
      service.addClient('user-1', res2 as unknown as Response);
      res1.data.length = 0;
      res2.data.length = 0;

      service.sendToUser('user-1', { type: 'document:processing', payload: { progress: 50 } });

      expect(res1.data.join('')).toContain('event: document:processing');
      expect(res2.data.join('')).toContain('event: document:processing');
    });

    it('should not send to other users', () => {
      const res1 = mockResponse();
      const res2 = mockResponse();
      service.addClient('user-1', res1 as unknown as Response);
      service.addClient('user-2', res2 as unknown as Response);
      res1.data.length = 0;
      res2.data.length = 0;

      service.sendToUser('user-1', { type: 'document:ready', payload: { documentId: 'x' } });

      expect(res1.data.join('')).toContain('document:ready');
      expect(res2.data.join('')).not.toContain('document:ready');
    });
  });

  describe('broadcast', () => {
    it('should send to all connected clients', () => {
      const res1 = mockResponse();
      const res2 = mockResponse();
      service.addClient('user-1', res1 as unknown as Response);
      service.addClient('user-2', res2 as unknown as Response);
      res1.data.length = 0;
      res2.data.length = 0;

      service.broadcast({ type: 'ping', payload: { ts: 1234 } });

      expect(res1.data.join('')).toContain('event: ping');
      expect(res2.data.join('')).toContain('event: ping');
    });
  });

  describe('totalConnections', () => {
    it('should return 0 when no clients connected', () => {
      expect(service.totalConnections()).toBe(0);
    });

    it('should correctly count across multiple users', () => {
      service.addClient('u1', mockResponse() as unknown as Response);
      service.addClient('u1', mockResponse() as unknown as Response);
      service.addClient('u2', mockResponse() as unknown as Response);
      expect(service.totalConnections()).toBe(3);
    });
  });
});
