import { Notice, PluginSettingTab } from "obsidian";

import { ProviderEditModal } from "./providerModal";

import { ProviderSetting } from "./schema";

import type { Setting as SettingItem, SettingDefinitionItem } from "obsidian";
import type { ChatSpace } from "../main";

class SettingTab extends PluginSettingTab {
  #plugin: ChatSpace;

  constructor(plugin: ChatSpace) {
    super(plugin.app, plugin);
    this.#plugin = plugin;
  }

  override getSettingDefinitions(): SettingDefinitionItem[] {
    const providers = this.#plugin.settings.providers;

    return [
      {
        type: "group",
        heading: "General",
        items: [
          {
            name: "Active provider",
            desc: "Provider used for chat conversations.",
            control: {
              type: "dropdown",
              key: "activeProvider",
              options: providers.reduce<Record<string, string>>((options, provider) => {
                options[provider.name] = provider.name;
                return options;
              }, {}),
              defaultValue: "",
              disabled: () => this.#plugin.settings.providers.length === 0,
            },
          },
          {
            name: "Prompts",
            desc: (() => {
              const desc = document.createDocumentFragment();
              desc.append(
                "Array of {<name>: <content>} object.",
                document.createElement("br"),
                "Example: [{\"name\": \"explain\", \"content\": \"explain the following content\"}]",
              );
              return desc;
            })(),
            control: {
              type: "textarea",
              key: "prompts",
              rows: 6,
            },
          },
        ],
      },
      {
        type: "list",
        heading: "Providers",
        emptyState: "No providers configured.",
        addItem: {
          name: "Add provider",
          action: () => {
            this.#addProvider();
          },
        },
        items: providers.map((provider) => {
          return {
            name: provider.name,
            desc: provider.baseURL,
            render: (setting: SettingItem) => {
              setting.addExtraButton((button) => {
                button
                  .setIcon("pencil")
                  .setTooltip("Edit provider")
                  .onClick(() => {
                    this.#editProvider(provider);
                  });
              });
              setting.addExtraButton((button) => {
                button
                  .setIcon("trash-2")
                  .setTooltip("Delete provider")
                  .onClick(() => {
                    this.#deleteProvider(provider);
                  });
              });
            },
          };
        }),
      },
    ];
  }

  override async setControlValue(key: string, value: unknown): Promise<void> {
    if (typeof value !== "string") return;

    if (key === "activeProvider") {
      this.#plugin.settings.activeProvider = value;
      await this.#save();
      this.#plugin.service.syncProvider();
    } else if (key === "prompts") {
      this.#plugin.settings.prompts = value;
      await this.#save();
    }
  }

  #addProvider(): void {
    new ProviderEditModal(this.#plugin, ProviderSetting.empty(), (saved) => {
      this.#plugin.settings.providers.push(saved);
      if (this.#plugin.settings.activeProvider === "") {
        this.#plugin.settings.activeProvider = saved.name;
      }

      void this.#save();
      this.#plugin.service.syncProvider();
      this.update();
    }).open();
  }

  #editProvider(provider: ProviderSetting): void {
    new ProviderEditModal(this.#plugin, provider, (saved) => {
      const oldName = provider.name;
      Object.assign(provider, saved);
      if (this.#plugin.settings.activeProvider === oldName) {
        this.#plugin.settings.activeProvider = saved.name;
      }

      void this.#save();
      this.#plugin.service.syncProvider();
      this.update();
    }).open();
  }

  #deleteProvider(provider: ProviderSetting): void {
    const providers = this.#plugin.settings.providers;
    const index = providers.indexOf(provider);

    if (index === -1) return;

    providers.splice(index, 1);
    if (this.#plugin.settings.activeProvider === provider.name) {
      this.#plugin.settings.activeProvider = providers[0]?.name ?? "";
    }

    void this.#save();
    this.#plugin.service.syncProvider();
    this.update();
  }

  async #save(): Promise<void> {
    return this.#plugin.saveSetting().catch(() => {
      new Notice("Failed to save setting");
    });
  }
}

export { SettingTab };
