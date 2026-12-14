import * as z from "zod";

import { Notice, Plugin } from "obsidian";

import { ChatService } from "./chat/service.svelte";
import { ChatView } from "./chat/view";
import { applyPrompt } from "./commands/prompt";
import { toggleChat } from "./commands/toggle";
import { Setting, SettingSchema } from "./setting/schema";
import { SettingTab } from "./setting/tab";

import type { App, PluginManifest } from "obsidian";

class ChatSpace extends Plugin {
  override settings: Setting;
  service!: ChatService;

  constructor(app: App, manifest: PluginManifest) {
    super(app, manifest);
    this.settings = new Setting([], "", "");
  }

  override async onload(): Promise<void> {
    await this.#loadSetting();

    this.addSettingTab(new SettingTab(this));

    this.registerView(
      ChatView.viewType,
      (leaf) => {
        return new ChatView(this.service, leaf);
      },
    );

    this.addCommand({
      id: "toggle-chat",
      name: "Toggle chat",
      callback: async () => {
        await toggleChat(this);
      },
    });
    this.addCommand({
      id: "apply-prompt",
      name: "Apply prompt",
      editorCallback: (editor, _) => {
        applyPrompt(this, editor);
      },
    });

    this.service = new ChatService(this);
  }

  /** Save settings to `data.json`. */
  async saveSetting(): Promise<void> {
    await this.saveData(this.settings);
  }

  /** Load `this.settings` from `data.json` and validate its format. */
  async #loadSetting(): Promise<void> {
    const loadedSetting = (await this.loadData()) as Partial<Setting>;

    try {
      this.settings = SettingSchema.parse(loadedSetting);
    } catch (err) {
      const message = err instanceof z.ZodError
        ? z.prettifyError(err)
        : err instanceof Error
        ? err.message
        : String(err);
      new Notice(`Invalid ChatSpace settings:\n${message}`);
    }
  }
}

export default ChatSpace;
export { ChatSpace };
