import { Notice, SecretStorage } from "obsidian";

import OpenAI from "openai";

type ReplyStatus =
  | "pending"
  | "streaming"
  | "done";

interface Reply {
  status: ReplyStatus;
  content: string;
}

interface Exchange {
  query: string;
  reply: Reply;
}

interface Config {
  apiKey: string;
  baseURL: string;
  modelName: string;
}

class ChatService {
  #config: Config;
  #secret: SecretStorage;
  #client!: OpenAI;

  #exchanges: Exchange[];
  #waiting: boolean;

  #abortController: AbortController | null;

  constructor(config: Config, secret: SecretStorage) {
    this.#config = config;
    this.#secret = secret;
    this.#updateClient();

    this.#exchanges = $state([]);
    this.#waiting = $state(false);

    this.#abortController = null;
  }

  /** Send content and asynchronously wait for response. **/
  async send(content: string): Promise<void> {
    if (content.trim() === "") return;

    const exchange = $state<Exchange>({
      query: content,
      reply: { status: "pending", content: "" },
    });
    this.#exchanges.push(exchange);

    const request: OpenAI.Responses.ResponseCreateParamsStreaming = {
      model: this.#config.modelName,
      input: this.#buildInput(),
      stream: true,
    };

    if (this.#waiting) this.stop();

    this.#waiting = true;
    this.#abortController = new AbortController();

    try {
      const stream = await this.#client.responses.create(
        request,
        { signal: this.#abortController.signal },
      );

      for await (const event of stream) {
        if (event.type !== "response.output_text.delta") continue;

        if (exchange.reply.status === "pending") {
          exchange.reply.status = "streaming";
        }
        exchange.reply.content += event.delta;
      }
    } catch {
      if (!this.#abortController?.signal.aborted) {
        new Notice("Failed to get response");
      }
    } finally {
      exchange.reply.status = "done";
      this.#waiting = false;
      this.#abortController = null;
    }
  }

  /** Stop receiving responses. **/
  stop(): void {
    this.#abortController?.abort();
    this.#waiting = false;
  }

  /** Clear current session's status. **/
  refresh(): void {
    this.stop();
    this.#exchanges.length = 0;
  }

  getExchanges(): Exchange[] {
    return this.#exchanges;
  }

  isWaiting(): boolean {
    return this.#waiting;
  }

  updateAPI(apiKey: string): void {
    this.#config.apiKey = apiKey;
    this.#updateClient();
  }

  updateURL(baseURL: string): void {
    this.#config.baseURL = baseURL;
    this.#updateClient();
  }

  updateModel(modelName: string): void {
    this.#config.modelName = modelName;
  }

  /** Build full conversation history as Responses API input items. **/
  #buildInput(): OpenAI.Responses.ResponseInputItem[] {
    const input: OpenAI.Responses.ResponseInputItem[] = [];
    for (const exchange of this.#exchanges) {
      input.push({ role: "user", content: exchange.query });
      input.push({ role: "assistant", content: exchange.reply.content });
    }
    return input;
  }

  #updateClient(): void {
    this.#client = new OpenAI({
      apiKey: this.#secret.getSecret(this.#config.apiKey),
      baseURL: this.#config.baseURL,
      dangerouslyAllowBrowser: true,
    });
  }
}

export { ChatService };
