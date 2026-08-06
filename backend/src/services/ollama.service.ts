import { config } from '../config/env';
import { logger } from '../config/logger';
import { ServiceUnavailableError } from '../utils/errors';

interface OllamaGenerateRequest {
  model: string;
  prompt: string;
  stream?: boolean;
  options?: {
    temperature?: number;
    num_predict?: number;
  };
}

interface OllamaGenerateResponse {
  response: string;
  done: boolean;
}

interface OllamaEmbedRequest {
  model: string;
  prompt: string;
}

interface OllamaEmbedResponse {
  embedding: number[];
}

export class OllamaService {
  private readonly baseUrl = config.OLLAMA_BASE_URL;
  private readonly model = config.OLLAMA_MODEL;
  private readonly embeddingModel = config.OLLAMA_EMBEDDING_MODEL;

  async generate(prompt: string, temperature = 0.3): Promise<string> {
    const body: OllamaGenerateRequest = {
      model: this.model,
      prompt,
      stream: false,
      options: { temperature, num_predict: 1024 },
    };

    try {
      const res = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        throw new Error(`Ollama returned ${res.status}: ${await res.text()}`);
      }

      const data = (await res.json()) as OllamaGenerateResponse;
      return data.response.trim();
    } catch (err) {
      logger.error('[Ollama] Generation failed', { err });
      throw new ServiceUnavailableError(
        'AI service is unavailable. Make sure Ollama is running locally.'
      );
    }
  }

  async embed(text: string): Promise<number[]> {
    const body: OllamaEmbedRequest = {
      model: this.embeddingModel,
      prompt: text,
    };

    try {
      const res = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        throw new Error(`Ollama embeddings returned ${res.status}: ${await res.text()}`);
      }

      const data = (await res.json()) as OllamaEmbedResponse;
      return data.embedding;
    } catch (err) {
      logger.error('[Ollama] Embedding failed', { err });
      throw new ServiceUnavailableError(
        'AI embedding service is unavailable. Make sure Ollama is running locally.'
      );
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`);
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const ollamaService = new OllamaService();
