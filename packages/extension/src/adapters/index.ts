import { chatgpt } from "./chatgpt.ts";
import { claude } from "./claude.ts";
import type { SiteAdapter } from "./types.ts";

export { chatgpt, claude };
export type { SiteAdapter };

export const ADAPTERS: readonly SiteAdapter[] = [chatgpt, claude];

/** The adapter for an exact hostname, or undefined. Look-alike hosts never match. */
export function adapterFor(hostname: string): SiteAdapter | undefined {
  return ADAPTERS.find((a) => a.hostnames.includes(hostname));
}
