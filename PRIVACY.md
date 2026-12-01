# Privacy policy: Waakhond

*Last updated: 1 December 2026 (version 1.0.0)*

Waakhond is a browser extension that replaces personal data in messages you type into ChatGPT (chatgpt.com, chat.openai.com) and Claude (claude.ai) with placeholders before they are sent, and shows the real values again in the replies on your screen.

## Summary

**Waakhond handles your personal data only inside your own browser. It never sends, sells or shares any data.**

## What Waakhond reads

On chatgpt.com, chat.openai.com and claude.ai only, Waakhond reads:

- the text of the message you are about to send, to find personal data in it;
- the text shown on the page, to find its own placeholders (such as `[PERSOON_1]`) and show the real values in their place.

It does not run on any other website.

## Personal data Waakhond handles

To do its job, Waakhond handles two kinds of user data, **only on your device**:

- **Personally identifiable information** found in your messages: names, addresses, email addresses, phone numbers, dates of birth, BSNs and IBANs.
- **Website content**: the text of the message you are about to send and of the AI's reply on the supported sites.

This data is processed in your browser to replace it before sending and to show it again in replies. It is never transmitted to us or to anyone else, never sold, and never used for any other purpose.

## What Waakhond stores

| Data | Where | How long |
|---|---|---|
| Your settings (on/off, which types to replace, whether to show the review) | `chrome.storage.local` on your computer | until you remove the extension |
| Which placeholder stands for which value | the memory of that browser tab only | until you reload or close the tab, or click **Forget everything in this tab** (**Vergeet alles in dit tabblad**) |

Personal data is never written to disk by Waakhond and is never stored in the extension's settings.

## What Waakhond sends

Nothing. Waakhond makes no network requests: no servers, no analytics, no crash reports, no update checks of its own (Chrome itself updates extensions installed from the Chrome Web Store). The extension's own pages block all network connections through their Content Security Policy.

The messages you send still go to the AI provider you are using, as they would without Waakhond. If you choose **Vervangen en versturen**, the provider receives the placeholders instead of the replaced values. If you choose **Origineel versturen**, the provider receives your message unchanged. What the provider does with your messages is covered by the provider's own privacy policy.

## Permissions

| Permission | Why |
|---|---|
| `storage` | to remember your settings |
| Access to chatgpt.com, chat.openai.com and claude.ai (content scripts) | to check messages before they are sent and to show real values in replies |

## Limited Use

The use of information received by Waakhond is limited to providing its single purpose: replacing personal data in messages to AI chatbots and showing it again locally. Waakhond does not transfer this information to anyone, does not use it for advertising, does not allow humans to read it, and does not use it to determine creditworthiness or for lending purposes.

## Children

Waakhond is not directed at children and collects no information from anyone.

## Changes

Changes to this policy are published in this file in the public repository, with the date at the top.

## Contact

Questions about privacy: open an issue at https://github.com/arjunb21/waakhond/issues.
