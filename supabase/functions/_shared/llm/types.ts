/**
 * Sağlayıcıdan bağımsız LLM arayüzü.
 *
 * Uygulamanın geri kalanı hangi modelin arkada olduğunu bilmiyor: hem sohbet
 * turu hem moderasyon kararı "bana bu şemaya uyan JSON üret" isteğinden ibaret.
 */

export type LlmTask = 'chat' | 'moderation';

export interface LlmMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface GenerateJsonParams {
  /**
   * Sistem promptu parçaları, sırayla. Anthropic bunları ayrı bloklar olarak
   * alıp ilkini önbelleğe alabiliyor; OpenAI uyumlu sağlayıcılar tek bir sistem
   * mesajında birleştirilmiş halini istiyor.
   */
  systemBlocks: string[];
  messages: LlmMessage[];
  maxTokens: number;
  schema: Record<string, unknown>;
  /** Şemanın adı — bazı sağlayıcılar zorunlu tutuyor. */
  schemaName: string;
}

export interface GenerateJsonResult {
  /** Ayrıştırılmış JSON. Sağlayıcı üretemezse null. */
  data: unknown | null;
  /**
   * Model güvenlik gerekçesiyle reddettiyse kategori adı. Yalnızca bunu
   * bildiren sağlayıcılarda (Anthropic) dolu gelir.
   */
  refusal: string | null;
}

export interface LlmProvider {
  readonly name: string;
  /** Hangi görevde hangi modelin kullanıldığını loglayabilmek için. */
  modelFor(task: LlmTask): string;
  generateJson(task: LlmTask, params: GenerateJsonParams): Promise<GenerateJsonResult>;
}
