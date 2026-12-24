import { Injectable, Logger } from '@nestjs/common';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);

  isConfigured(): boolean {
    return Boolean(process.env.OPENAI_API_KEY?.trim());
  }

  status() {
    const baseUrl = process.env.OPENAI_BASE_URL?.trim() || '';
    const gemini = /generativelanguage\.googleapis\.com/i.test(baseUrl);
    return {
      configured: this.isConfigured(),
      provider: this.isConfigured()
        ? gemini
          ? 'gemini'
          : 'openai-compatible'
        : 'none',
      model:
        process.env.OPENAI_MODEL?.trim() ||
        (gemini ? 'gemini-3.5-flash-lite' : 'gpt-4o-mini'),
    };
  }

  async complete(
    messages: LlmMessage[],
    options?: { temperature?: number; maxTokens?: number },
  ): Promise<string | null> {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) return null;

    const baseUrl = (
      process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1'
    ).replace(/\/$/, '');
    const gemini = /generativelanguage\.googleapis\.com/i.test(baseUrl);
    const model =
      process.env.OPENAI_MODEL?.trim() ||
      (gemini ? 'gemini-3.5-flash-lite' : 'gpt-4o-mini');

    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: options?.temperature ?? 0.3,
          max_tokens: options?.maxTokens ?? 280,
          messages,
        }),
        signal: AbortSignal.timeout(gemini ? 12000 : 8000),
      });

      if (!res.ok) {
        this.logger.warn(`LLM request failed with status ${res.status}`);
        return null;
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      return text || null;
    } catch (err) {
      this.logger.warn(
        `LLM request error: ${err instanceof Error ? err.message : 'unknown'}`,
      );
      return null;
    }
  }
}
