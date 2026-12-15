<script lang="ts">
import { Notice, setIcon } from "obsidian";

import InputBox from "./InputBox.svelte";
import Markdown from "./Markdown.svelte";

import type { ChatService } from "./service.svelte";
import type { ChatView } from "./view";

interface Props {
  view: ChatView;
  service: ChatService;
}

let { view, service }: Props = $props();

let boxList!: HTMLDivElement;
let inputBox!: InputBox;

function copy(content: string): void {
  navigator.clipboard.writeText(content)
    .then(() => new Notice("Copied message"))
    .catch(() => new Notice("Failed to copy message"));
}

/** Scroll up by `ratio` x clientHeight */
export function scrollDown(ratio: number): void {
  boxList.scrollBy(0, boxList.clientHeight * ratio);
}

/** Scroll up by `ratio` x clientHeight */
export function scrollUp(ratio: number): void {
  boxList.scrollBy(0, -boxList.clientHeight * ratio);
}

export function focusInputBox(): void {
  inputBox.focus();
}
</script>

<div class="component">
  <div class="qrbox-list" bind:this={boxList}>
    {#each service.getExchanges() as exchange}
      {@const pending = exchange.reply.status === "pending"}
      <div class="query-box">
        <span
          class="query-icon"
          {@attach (node: HTMLSpanElement) => {
            setIcon(node, "user-round");
          }}
        ></span>
        <Markdown view={view} getContent={() => exchange.query} />
        <button
          class="copy-button"
          aria-label="Copy"
          onclick={() => {
            copy(exchange.query);
          }}
        >
          <span
            class="copy-icon"
            {@attach (node: HTMLSpanElement) => {
              setIcon(node, "copy");
            }}
          ></span>
        </button>
      </div>
      <div class="reply-box" aria-busy={pending}>
        <span
          class="reply-icon"
          {@attach (node: HTMLSpanElement) => {
            setIcon(node, "bot");
          }}
        ></span>
        {#if pending}
          <span
            class="pending-indicator"
            role="status"
            aria-label="waiting for response"
          >
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
            <span aria-hidden="true"></span>
          </span>
        {:else}
          <Markdown view={view} getContent={() => exchange.reply.content} />
        {/if}
        <button
          class="copy-button"
          aria-label="Copy"
          onclick={() => {
            copy(exchange.reply.content);
          }}
        >
          <span
            class="copy-icon"
            {@attach (node: HTMLSpanElement) => {
              setIcon(node, "copy");
            }}
          ></span>
        </button>
      </div>
    {/each}
  </div>
  <InputBox service={service} bind:this={inputBox} />
</div>

<style>
.component {
  /* Properties for serving as a container element */ 
  display: flex;
  flex-direction: column;

  /* Properties for serving as a contained element */
  height: 100%;
  width: 100%;

  font-size: var(--font-text-size);
  font-family: var(--font-interface-theme), var(--font-text-theme), var(--font-monospace-theme);
  background-color: var(--background-primary);
}

.qrbox-list {
  /* Properties for serving as a container element */ 
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: auto;

  /* Properties for serving as a contained element */
  flex: 8.5; 
}

.query-box, .reply-box {
  /* Properties for serving as a container element */ 
  display: inline-flex;
  flex-direction: row;

  position: relative;
  border-radius: 4px;
  border: 1px solid var(--background-primary-alt);

  padding: 16px;
  background-color: var(--background-primary-alt);

  /* Properties for serving as a contained element */
  margin: 4px;
}

.query-icon, .reply-icon {
  flex: 3;

  --icon-size: 24px;
}

.copy-button {
  position: absolute;
  bottom: 4px;
  right: 4px;
  cursor: pointer;
  border-radius: 8px;
  box-shadow: none;
  background: none;
}

.copy-button:hover {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.copy-icon {
  --icon-size: 16px;
}

.pending-indicator {
  /* Properties for serving as a container element */
  display: inline-flex;
  align-items: center;
  gap: 4px;

  /* Properties for serving as a contained element */
  flex: 70;
  min-height: 1.5em;
  margin: 1.5px;
  padding-left: 2px;
}

.pending-indicator span {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background-color: var(--text-muted);
  animation: pending-wave 1.2s ease-in-out infinite;
}

.pending-indicator span:nth-child(2) {
  animation-delay: 0.15s;
}

.pending-indicator span:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes pending-wave {
  0%, 60%, 100% {
    opacity: 0.35;
    transform: translateY(0) scale(0.85);
  }
  30% {
    opacity: 1;
    transform: translateY(-3px) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pending-indicator span:nth-child(n) {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
</style>
