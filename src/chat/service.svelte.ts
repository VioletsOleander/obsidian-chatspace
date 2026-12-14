import { Notice } from "obsidian";

import OpenAI from "openai";

import { ProviderSetting } from "../setting/schema";

import type { ChatSpace } from "../main";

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

class ChatService {
  #plugin: ChatSpace;
  #provider: ProviderSetting;
  #client: OpenAI | null;

  #exchanges: Exchange[];
  #waiting: boolean;

  #abortController: AbortController | null;

  constructor(plugin: ChatSpace) {
    this.#plugin = plugin;
    this.#provider = $state(structuredClone(
      this.#plugin.settings.getActiveProvider() ?? ProviderSetting.empty(),
    ));
    this.#client = this.#buildClient();

    this.#exchanges = $state([]);
    this.#waiting = $state(false);

    this.#abortController = null;
  }

  /** Send content and asynchronously wait for response. **/
  async send(content: string): Promise<void> {
    if (content.trim() === "") return;

    if (this.#client === null) {
      new Notice("Provider is not configured");
      return;
    }
    if (this.#provider.activeModel === "") {
      new Notice("No model selected");
      return;
    }

    const exchange = $state<Exchange>({
      query: content,
      reply: { status: "pending", content: "" },
    });
    this.#exchanges.push(exchange);

    const request: OpenAI.Responses.ResponseCreateParamsStreaming = {
      model: this.#provider.activeModel,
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

  getModels(): string[] {
    return this.#provider.models;
  }

  getModel(): string {
    return this.#provider.activeModel;
  }

  isWaiting(): boolean {
    return this.#waiting;
  }

  syncModel(model: string): void {
    if (model === this.#provider.activeModel) return;

    this.#provider.activeModel = model;
    const provider = this.#plugin.settings.getActiveProvider()!;
    provider.activeModel = model;
    void this.#plugin.saveSetting().catch(() => {
      new Notice("Failed to save setting");
    });
  }

  syncProvider(): void {
    Object.assign(
      this.#provider,
      structuredClone(this.#plugin.settings.getActiveProvider() ?? ProviderSetting.empty()),
    );
    this.#client = this.#buildClient();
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

  #buildClient(): OpenAI | null {
    if (this.#provider.apiKey === "" || this.#provider.baseURL === "") {
      return null;
    }

    const apiKey = this.#plugin.app.secretStorage.getSecret(this.#provider.apiKey);
    if (apiKey === null || apiKey === "") {
      return null;
    }

    return new OpenAI({
      apiKey,
      baseURL: this.#provider.baseURL,
      dangerouslyAllowBrowser: true,
    });
  }
}

export { ChatService };
