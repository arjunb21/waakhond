/**
 * A stand-in for chatgpt.com and claude.ai, for end-to-end tests without a login.
 * It uses the same editor both sites use (ProseMirror) with the same DOM hooks
 * the adapters look for, sends on Enter or the send button, and streams back a
 * fake reply that quotes the message it received.
 *
 * The page records exactly what it "sent to the AI" in window.__sent, so tests
 * can assert that no personal data left the page.
 */
import { baseKeymap } from "prosemirror-commands";
import { keymap } from "prosemirror-keymap";
import { schema } from "prosemirror-schema-basic";
import { EditorState } from "prosemirror-state";
import type { Command } from "prosemirror-state";
import { EditorView } from "prosemirror-view";

declare global {
  interface Window {
    __sent: string[];
  }
}

const site = document.documentElement.dataset.waakhondMock as "chatgpt" | "claude";
window.__sent = [];

const mount = document.getElementById("editor") as HTMLElement;
const thread = document.getElementById("thread") as HTMLElement;
const sendButton = document.getElementById("send") as HTMLButtonElement;

const send: Command = (state) => {
  const text = state.doc.textBetween(0, state.doc.content.size, "\n", "\n").trim();
  if (text === "") return true;
  window.__sent.push(text);
  addMessage("user", text);
  // Clear the editor like the real sites do.
  view.dispatch(state.tr.delete(0, state.doc.content.size));
  void streamReply(`Here is a short summary: ${text} Anything else I can help with?`);
  return true;
};

const view = new EditorView(mount, {
  state: EditorState.create({
    schema,
    plugins: [keymap({ Enter: send, "Shift-Enter": baseKeymap.Enter ?? (() => false) }), keymap(baseKeymap)],
  }),
  attributes:
    site === "chatgpt"
      ? { id: "prompt-textarea", class: "ProseMirror", "aria-label": "Message" }
      : { class: "ProseMirror", "aria-label": "Write your prompt to Claude" },
});

sendButton.addEventListener("click", () => send(view.state, view.dispatch, view));

function addMessage(role: "user" | "assistant", text: string): Text {
  const wrapper = document.createElement("div");
  wrapper.className = `msg ${role}`;
  if (site === "chatgpt") wrapper.dataset.messageAuthorRole = role;
  else wrapper.dataset.testid = role === "user" ? "user-message" : "assistant-message";
  const p = document.createElement("p");
  const node = document.createTextNode(text);
  p.append(node);
  wrapper.append(p);
  thread.append(wrapper);
  return node;
}

/** Stream like a real chat: one text node whose data grows, the way React updates it. */
async function streamReply(full: string): Promise<void> {
  await new Promise((r) => setTimeout(r, 150));
  const node = addMessage("assistant", "");
  for (let i = 0; i <= full.length; i += 7) {
    node.data = full.slice(0, i);
    await new Promise((r) => setTimeout(r, 15));
  }
  node.data = full;
  document.body.dataset.replyDone = String(window.__sent.length);
}
