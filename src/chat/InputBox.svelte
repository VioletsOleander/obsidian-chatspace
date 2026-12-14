<script lang="ts">
import { setIcon } from "obsidian";

import type { ChatService } from "./service.svelte";

interface Props {
  service: ChatService;
}

let { service }: Props = $props();
let textArea!: HTMLTextAreaElement;

let models = $derived(service.getModels());
let currentModel = $derived(service.getModel());
let shouldListModels = $state(false);

function send(): void {
  void service.send(textArea.value);
  textArea.value = "";
}

export function focus(): void {
  textArea.focus();
}
</script>

<div class="input-box">
  {#if models.length > 0}
    <div
      class="model-picker"
      onfocusout={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
          shouldListModels = false;
        }
      }}
    >
      {#if shouldListModels}
        <div class="model-list" role="listbox" aria-label="Models">
          {#each models as model}
            <button
              class="model-option"
              class:selected={model === currentModel}
              role="option"
              aria-selected={model === currentModel}
              onclick={() => {
                service.syncModel(model);
                shouldListModels = false;
              }}
            >
              {model}
            </button>
          {/each}
        </div>
      {/if}
      <button
        class="model-trigger"
        aria-label="Model"
        aria-expanded={shouldListModels}
        onclick={() => {
          shouldListModels = !shouldListModels;
        }}
      >
        <span class="model-name">{currentModel}</span>
        <span
          class="model-arrow"
          class:open={shouldListModels}
          {@attach (node: HTMLSpanElement) => {
            setIcon(node, "chevron-right");
          }}
        ></span>
      </button>
    </div>
  {/if}
  <textarea
    class="input-textarea"
    bind:this={textArea}
    onkeydown={(event: KeyboardEvent) => {
      if (service.isWaiting()) return;
      if (event.key !== "Enter" || event.shiftKey) return;

      event.preventDefault();
      send();
    }}
    {@attach (node: HTMLTextAreaElement) => {
      node.focus();
    }}
  ></textarea>
  <button
    class="newchat-button"
    aria-label="New Chat"
    onclick={() => {
      service.refresh();
    }}
  >
    <span
      class="newchat-icon"
      {@attach (node: HTMLSpanElement) => {
        setIcon(node, "message-circle-plus");
      }}
    ></span>
  </button>
  {#if service.isWaiting()}
    <button
      class="stop-button"
      aria-label="Stop"
      onclick={() => {
        service.stop();
      }}
    >
      <span
        class="stop-icon"
        {@attach (node: HTMLSpanElement) => {
          setIcon(node, "square");
        }}
      ></span>
    </button>
  {:else}
    <button
      class="send-button"
      aria-label="Send"
      onclick={() => {
        if (textArea.value.trim() === "") return;
        send();
      }}
    >
      <span
        class="send-icon"
        {@attach (node: HTMLSpanElement) => {
          setIcon(node, "send");
        }}
      ></span>
    </button>
  {/if}
</div>

<style>
.input-box {
  /* Properties for serving as a container element */ 
  position: relative;

  /* Properties for serving as a contained element */
  flex: 1.5;
  height: 100%; 
  width: 100%;
}

.model-picker {
  position: absolute;
  left: 3px;
  bottom: 3px;
  z-index: 1;
  font-family: var(--font-interface);
}

.model-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 0 26px 0 10px;
  border: none;
  border-radius: 8px;
  background: none;
  box-shadow: none;
}

.model-trigger:hover {
  background-color: var(--background-modifier-hover);
}


.model-arrow {
  position: absolute;
  right: 10px;
  top: 50%;
  display: inline-flex;
  justify-content: center;
  width: 14px;
  line-height: 0;
  transform: translateY(-50%);
  transition: transform 0.2s ease;
}

.model-arrow.open {
  transform: translateY(-50%) rotate(-90deg);
}

.model-list {
  position: absolute;
  left: 0;
  bottom: 100%;
  width: 100%;
}

.model-option {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  padding: 6px 26px 6px 10px;
  border: none;
  border-radius: 8px;
  background: none;
  box-shadow: none;
  color: var(--text-normal);
  text-align: left;
  cursor: pointer;
}

.model-option:hover {
  background-color: var(--background-modifier-hover);
}

.model-option.selected::after {
  content: "✓";
  position: absolute;
  right: 10px;
  top: 50%;
  display: inline-flex;
  justify-content: center;
  width: 14px;
  transform: translateY(-50%);
}

.input-textarea {
  /* Properties for serving as a container element */ 
  overflow: auto;

  /* Properties for serving as a contained element */
  height: 100%;
  width: 100%;
  resize: none;
  padding-right: 32px;

  font-size: inherit;
  font-family: inherit;
}

.newchat-button {
  position: absolute;
  top: 3px;
  right: 3px;
  cursor: pointer;
  border-radius: 8px;
  box-shadow: none;
  background: none;
}

.newchat-button:hover {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.newchat-icon {
  --icon-size: 16px;
}

.send-button, .stop-button {
  position: absolute;
  bottom: 3px;
  right: 3px;
  cursor: pointer;
  border-radius: 8px;
  box-shadow: none;
  background: none;
}

.send-button:hover, .stop-button:hover {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.send-icon, .stop-icon {
  --icon-size: 16px;
}
</style>
