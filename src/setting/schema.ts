import * as z from "zod";

class ProviderSetting {
  name: string;
  baseURL: string;
  apiKey: string;
  models: string[];
  activeModel: string;

  constructor(
    name: string,
    baseURL: string,
    apiKey: string,
    models: string[],
    activeModel: string,
  ) {
    this.name = name;
    this.baseURL = baseURL;
    this.apiKey = apiKey;
    this.models = models;
    this.activeModel = activeModel;
  }

  static empty(): ProviderSetting {
    return new ProviderSetting("", "", "", [], "");
  }
}

class Setting {
  providers: ProviderSetting[];
  activeProvider: string;
  prompts: string;

  constructor(
    providers: ProviderSetting[],
    activeProvider: string,
    prompts: string,
  ) {
    this.providers = providers;
    this.activeProvider = activeProvider;
    this.prompts = prompts;
  }

  getActiveProvider(): ProviderSetting | undefined {
    return this.providers.find((provider) => provider.name === this.activeProvider);
  }
}

const ProviderSettingSchema = z.object({
  name: z.string().min(1),
  baseURL: z.string(),
  apiKey: z.string(),
  models: z.array(z.string().min(1)),
  activeModel: z.string(),
}).transform((value) =>
  new ProviderSetting(
    value.name,
    value.baseURL,
    value.apiKey,
    value.models,
    value.activeModel,
  )
);

const SettingSchema: z.ZodType<Setting> = z.object({
  providers: z.array(ProviderSettingSchema),
  activeProvider: z.string(),
  prompts: z.string(),
}).superRefine((setting, ctx) => {
  const names = new Set<string>();

  for (const [index, provider] of setting.providers.entries()) {
    if (names.has(provider.name)) {
      ctx.addIssue({
        code: "custom",
        path: ["providers", index, "name"],
        message: `Duplicate provider name: ${provider.name}`,
      });
    }
    names.add(provider.name);

    const modelSet = new Set<string>();
    for (const [modelIndex, model] of provider.models.entries()) {
      if (modelSet.has(model)) {
        ctx.addIssue({
          code: "custom",
          path: ["providers", index, "models", modelIndex],
          message: `Duplicate model in provider ${provider.name}: ${model}`,
        });
      }
      modelSet.add(model);
    }

    if (provider.models.length === 0) {
      if (provider.activeModel !== "") {
        ctx.addIssue({
          code: "custom",
          path: ["providers", index, "activeModel"],
          message: "Active model must be empty when provider has no models",
        });
      }
    } else if (!provider.models.includes(provider.activeModel)) {
      ctx.addIssue({
        code: "custom",
        path: ["providers", index, "activeModel"],
        message: `Active model must be one of provider ${provider.name}'s models`,
      });
    }
  }

  if (setting.providers.length === 0) {
    if (setting.activeProvider !== "") {
      ctx.addIssue({
        code: "custom",
        path: ["activeProvider"],
        message: "Active provider must be empty when no providers are configured",
      });
    }
  } else if (!setting.providers.some((provider) => provider.name === setting.activeProvider)) {
    ctx.addIssue({
      code: "custom",
      path: ["activeProvider"],
      message: `Active provider does not exist: ${setting.activeProvider}`,
    });
  }
}).transform((value) =>
  new Setting(
    value.providers,
    value.activeProvider,
    value.prompts,
  )
);

export { ProviderSetting, Setting, SettingSchema };
