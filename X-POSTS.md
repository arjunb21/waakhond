# X posts

Draft posts, one per milestone. Not posted. Each is at most 280 characters (checked by script when this file was written).

## Launch thread (final)

**Post 1, with the video** (attach `waakhond-demo.mp4`; 258 characters)

I built a Chrome extension that stops ChatGPT and Claude from ever seeing your personal data.

Before you hit send, Waakhond swaps names, BSNs, IBANs and addresses for placeholders. The AI answers, and you see the real values again.

100% local. Open source.

**Post 2, reply to post 1, with the link** (243 characters)

How it works:
• BSN checked with the elfproef, IBAN with mod-97
• names via Dutch name lists + context clues
• tested on 600 synthetic texts: BSN/IBAN 100%, names 95.8% precision on unseen texts
• English + Dutch

Code: github.com/arjunb21/waakhond

**Post 3, reply to post 2** (106 characters)

Funniest moment while testing: ChatGPT warned me not to share my BSN in a chat.

It only ever saw [BSN_1].

## Launch post (earlier single-post version)

Attach `docs/images/demo.gif` (or the MP4 version in your Downloads folder). The demo uses the English interface.

I built Waakhond: a Chrome extension that swaps Dutch personal data (BSN, IBAN, names, addresses) for placeholders before your message reaches ChatGPT or Claude, then shows the real values again on your screen.

100% local. 0 network requests. Open source:
github.com/arjunb21/waakhond

*280 characters as X counts them (a link counts as 23)*

### Reply to the launch post

How it works:
• BSN checked with the elfproef, IBAN with mod-97
• names via Dutch name lists + context
• tested on 600 synthetic texts: BSN/IBAN 100%, names 95.8% precision on unseen texts

Funniest moment: ChatGPT warned me not to share my BSN. It only ever saw [BSN_1].

*271 characters*

## Milestone 1: the detector's checksums

Building Waakhond: a Chrome extension that swaps Dutch personal data for placeholders before it reaches ChatGPT/Claude. Step 1: the elfproef. A random 9-digit number passes it ~1 in 11, so order numbers stay, BSNs go. 100% local, zero network requests.

*252 characters*

## Milestone 2: an honest test set

How do you test a privacy tool without real people's data? 600 synthetic Dutch texts in 3 splits: 400 generated, plus 200 written by a separate process that never saw the code. Baseline for names on the held-out set: 86.0% precision, 81.6% recall.

*247 characters*

## Milestone 3: error analysis on names

Found the bug behind a big chunk of missed names: the surname "Dijk" (as in van Dijk, one of the most common Dutch names) matched my street rule "-dijk". Names on the never-touched held-out set: 81.6% -> 92.9% recall, 86.0% -> 95.8% precision.

*243 characters*

## Milestone 4: a validation split proved me wrong

My rule: lowercase @handles are people, capitalised ones are brands. Independent validation texts said the opposite: @hr, @sales, @servicedesk are teams; @Rishi is a person. Flipped the rule. This is why you keep a split you didn't write yourself.

*247 characters*

## Milestone 5: the extension works, end to end

Waakhond now catches Enter/send on ChatGPT and Claude, shows which fields it will replace, rewrites the editor, reads it back and only sends if the safe text is really there. 8 Playwright tests on ProseMirror mocks; 0 requests leave the machine.

*245 characters*

## Milestone 6: a security review caught a real leak

Security review caught a subtle one: putting restored names back into the page DOM lets the site's own scripts (and session replay) read them again. Fix: render real values in closed shadow roots. Screen readers see "Sanne", page JS sees an empty span.

*252 characters*

## Milestone 7: an independent code review

Ran an independent code review on Waakhond before going public. It found 3 real bugs that 205 passing tests missed, e.g. after a tab reload, placeholder numbers restarted, so an old reply could show the wrong person's name. Each fix started with a failing test.

*261 characters*

## Milestone 8: open source

Waakhond is open source (MIT). Dutch PII detector + Chrome extension, one permission (storage), no servers. Held-out results: BSN/IBAN/email 100%, names 95.8% precision / 92.9% recall. Honest limitations in the README. Feedback welcome.

*236 characters*
