import { Modal, SecretComponent, Setting as SettingItem } from "obsidian";

import type { TextAreaComponent, TextComponent } from "obsidian";
import type { ChatSpace } from "../main";
import type { ProviderSetting } from "./schema";

class ProviderEditModal extends Modal {
  #draft: ProviderSetting;
  #onSave: (provider: ProviderSetting) => void;

  constructor(
    plugin: ChatSpace,
    initial: ProviderSetting,
    onSave: (provider: ProviderSetting) => void,
  ) {
    super(plugin.app);
    this.#draft = structuredClone(initial);
    this.#onSave = onSave;
  }

  override onOpen(): void {
    const contentEl = this.contentEl;
    contentEl.empty();
    contentEl.createEl("h2", { text: "Edit provider" });

    new SettingItem(contentEl)
      .setName("Name")
      .setDesc("Unique provider name.")
      .addText((text: TextComponent) =>
        text
          .setPlaceholder("Enter provider name")
          .setValue(this.#draft.name)
          .onChange((value: string) => {
            this.#draft.name = value;
          })
      );

    new SettingItem(contentEl)
      .setName("Base URL")
      .setDesc("OpenAI format. Example: https://dashscope.aliyuncs.com/compatible-mode/v1")
      .addText((text: TextComponent) =>
        text
          .setPlaceholder("https://api.openai.com/v1")
          .setValue(this.#draft.baseURL)
          .onChange((value: string) => {
            this.#draft.baseURL = value;
          })
      );

    new SettingItem(contentEl)
      .setName("API key")
      .setDesc("Secret used as the API key.")
      .addComponent((element: HTMLElement) => {
        return new SecretComponent(this.app, element)
          .setValue(this.#draft.apiKey)
          .onChange((value: string) => {
            this.#draft.apiKey = value;
          });
      });

    new SettingItem(contentEl)
      .setName("Models")
      .setDesc("One model name per line.")
      .addTextArea((text: TextAreaComponent) =>
        text
          .setPlaceholder("Example:\ngpt-4.1\nqwen-flash")
          .setValue(this.#draft.models.join("\n"))
          .onChange((value: string) => {
            this.#draft.models = this.#parseModels(value);
          })
      );

    new SettingItem(contentEl)
      .addButton((button) =>
        button
          .setButtonText("Save")
          .setCta()
          .onClick(() => {
            this.#save();
          })
      )
      .addButton((button) =>
        button
          .setButtonText("Cancel")
          .onClick(() => {
            this.close();
          })
      );
  }

  override onClose(): void {
    this.contentEl.empty();
  }

  #save(): void {
    if (!this.#draft.models.includes(this.#draft.activeModel)) {
      this.#draft.activeModel = this.#draft.models[0] ?? "";
    }

    this.#onSave(this.#draft);
    this.close();
  }

  #parseModels(value: string): string[] {
    const models: string[] = [];
    for (const line of value.split(/\r?\n/)) {
      const model = line.trim();
      models.push(model);
    }
    return models;
  }
}

export { ProviderEditModal };
