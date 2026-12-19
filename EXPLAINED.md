# Waakhond, explained

This is the plain-language tour of how Waakhond works, part by part. No prior knowledge needed.

## The idea in one paragraph

When you type a message into ChatGPT or Claude, it goes to a company's servers. If the message contains a client's name, their BSN or their bank number, that data has now left your computer. Waakhond sits in between. Just before the message is sent, it looks for Dutch personal data, swaps each piece for a label such as `[PERSOON_1]` or `[BSN_1]`, and only then lets the message go. The AI answers using those labels. When the answer appears on your screen, Waakhond puts the real values back, so you read "Beste Sanne" while the AI only ever saw "Beste [PERSOON_1]".

## The three parts of the project

```text
packages/detector    finds personal data in text (works anywhere: browser, server)
packages/extension   the Chrome extension: catches "send", shows the review, restores replies
testset/ + eval/     600 example texts with the right answers, and a script that grades the detector
```

---

## 1. The detector: how it finds personal data

The detector reads a piece of text and returns a list like "characters 4 to 9 are a PERSOON, characters 23 to 32 are a BSN". It has one small "recognizer" per type.

### Numbers with a built-in check digit

Some Dutch numbers contain their own proof of validity.

- **BSN (burgerservicenummer).** Nine digits. Multiply them by 9, 8, 7, 6, 5, 4, 3, 2 and −1, add everything up, and the total must be divisible by 11. This is the *elfproef*. A random 9-digit number passes it only about 1 time in 11, so an order number like 123456789 is ignored, while a real-shaped BSN like 111222333 is caught.
- **IBAN.** Move the first four characters to the end, turn letters into numbers (A=10, B=11, …), and the huge number that results, divided by 97, must leave remainder 1. A typo breaks this, so made-up IBANs are not flagged.

Because of these checks, these two types are almost never wrong.

### Numbers and text with a recognisable shape

- **E-mail:** something@something.something.
- **Phone:** a 0 followed by nine more digits (06 for mobile, 010/020/0172… for landlines), or +31 / 0031 in front. Spaces and dashes in between are allowed. Free-phone numbers like 0800 are skipped.
- **Postcode:** four digits (not starting with 0) and two capital letters. "SA", "SD" and "SS" are never used in real postcodes, and units like "2000 KM" or "1200 GB" are skipped.
- **Address:** a word that ends like a street (-straat, -laan, -weg, -gracht, -kade…) followed by a house number. Streets without such an ending (Damrak, Rokin) are found when a postcode follows them or when they come after "Adres:".
- **Date of birth:** a date counts only if words like "geboren", "geb." or "geboortedatum" come just before it. A meeting date is not a date of birth.

There is also a "don't be fooled" rule: if the text says *ordernummer*, *klantnummer*, *factuur* or *kenmerk* right before a number, that number is a business reference, not personal data.

### Characters that only look ordinary

Text copied from Word, a PDF or a web page often contains characters that look normal but are not: a "no-break space" inside an IBAN, a long dash in a phone number, or an invisible character in an e-mail address. A rule that looks for an ordinary space does not match them.

So when a message has such characters, the detector also reads a plain copy of it, with ordinary spaces, dashes and digits. It finds the data in the copy, then works out which characters in your real message that was, and replaces those. Your own text is not changed in any other way.

Your real message is always read first. The plain copy may add to what was found there, but never take anything away. That matters when a long dash stands between two values, such as an IBAN and an e-mail address: in the plain copy they seem to be stuck together.

### Names: the hard part

Names have no check digit, and many Dutch surnames are ordinary words: Bakker (baker), Visser (fisher), de Boer (farmer), Smit (smith). So the name recognizer collects clues:

| Clue | Example | Found |
|---|---|---|
| Title or relation before it | "mevrouw **Visser**", "mijn zus **Lotte**" | yes |
| Greeting or closing | "Beste **Sanne**,", "Groet,⏎**Daan**" | yes |
| Initials | "**J.P. de Vries**" | yes |
| Known first name | "**Pieter de Vries** belde" | yes |
| Known surname that is not a normal word | "**Jansen** belt terug" | yes |
| Form field or email header | "Naam: **Anissa Kloosterboer**", "Van: **Mei Ling Tan** <…>" | yes |
| Surname that is also a word, without a clue | "ik ga naar de **bakker**" | no, correctly |
| Earlier mention | "Pieter Bakker komt. **Bakker** neemt…" | yes, through "name memory" |

It also knows what is *not* a person: company names ("Bakkerij Jansen", anything ending in -stichting or -bedrijf), cities ("Den Bosch"), department handles ("@hr", "@sales").

When two recognizers claim the same text, the most specific one wins. "sanne.devries@example.nl" contains a name but is an email; the digits inside an IBAN are never a BSN.

### Swapping and swapping back

The `Pseudonymizer` turns the detections into labels. It remembers which label belongs to which value, so "Sanne" is `[PERSOON_1]` in every message of the conversation, and "Daan" becomes `[PERSOON_2]`. It can also *restore*: turn `[PERSOON_1]` back into "Sanne". This memory exists only while the browser tab is open.

---

## 2. The test set and the grading

To know how good the detector is, you need texts where you already know the right answer. Using real people's data is not allowed, so all 600 texts are **synthetic**: names are random combinations of common first names and surnames, numbers are random but pass their checksums, email addresses use the reserved `example.com` / `example.nl` domains.

The texts come in three groups:

- **400 generated texts** (dev): a script fills in templates (emails, client notes, chats, invoices, forms). Each label's exact start and end position is recorded as the text is built.
- **100 validation texts**: written by a separate process that never saw the detector, in the style of real things people paste into ChatGPT. Used to choose between rule ideas.
- **100 held-out texts**: written the same way, never looked at. This is the honest score.

Why three? If I write both the examples and the rules, I will mostly test whether I can guess my own examples. The independent texts catch that. They did: one of my rules (lowercase @-handles are people) turned out to be backwards in realistic text.

The grading script (`npm run eval`) runs the detector on every text and counts, per type:

- **Precision**: of everything Waakhond replaced, how much really was personal data. Low precision means annoying extra replacements.
- **Recall**: of all the personal data, how much Waakhond found. Low recall means leaks.

It writes the result to `eval/RESULTS.md`. CI fails if any structured type (BSN, IBAN, email, phone, postcode) drops below 95%.

---

## 3. The Chrome extension

### What runs where

```text
chatgpt.com / claude.ai tab
 └─ content script (content.js)        runs inside the page, in its own isolated world
     ├─ site adapter                   knows where this site's editor and send button are
     ├─ SendGuard                      stops "send", asks, rewrites, sends
     ├─ ReviewPanel                    the yellow panel you see
     ├─ ReplyRestorer                  shows real values in replies
     └─ Pseudonymizer (from detector)  the label memory, for this tab only

toolbar popup (popup.html)             switches, and "forget everything in this tab"
chrome.storage.local                   only the switches. Never personal data.
```

There is no background script and there are no servers. The extension asks Chrome for one permission: `storage`, for the switches.

### Adapters: small on purpose

ChatGPT and Claude change their web pages often. Everything site-specific sits in two tiny files (`adapters/chatgpt.ts`, `adapters/claude.ts`): a list of ways to find the editor and the send button. When a site changes, only one or two lines there need updating.

### Catching "send"

When you press Enter or click send (in the main message box, or in the box for editing an earlier message), the browser creates an event. Waakhond listens for these events *before* the website does (the "capture phase"). If your message has no personal data, it does nothing and the site sends as normal. If it does:

1. It stops the event, so the site does not send.
2. It shows the review panel: one row per value found, with a tick box, and the message as it will be sent.
3. You choose:
   - **Vervangen en versturen** (or Enter): replace the ticked values and send;
   - **Origineel versturen**: send this one message unchanged (the "undo for this message");
   - **Terug** (or Esc): go back and edit.
4. To replace, it "pastes" the new text into the editor, the same way you would, because both sites use an editor called ProseMirror that ignores other kinds of changes.
5. It **reads the editor back**. Only if it now holds exactly the safe text does Waakhond press send itself. If not, it does not send and tells you. A blocked message is better than a leaked one.

### Showing the real values again

The AI's answer contains labels like `[PERSOON_1]`. Waakhond watches the page for new text and, where a label appears, shows the real value in its place, with a thin dotted yellow underline so you can see it was restored.

There is a subtlety here, found in the security review. The chat website's own code can read everything on its page. If Waakhond simply wrote "Sanne" into the page, the website could pick it up again. So Waakhond draws the real value inside a **closed shadow root**: a small private box that the browser displays (and reads out to screen readers), but that the website's code cannot look into. Where the label was, the website's code now finds only an empty box.

### Labels from an earlier visit

After a reload, Waakhond's memory is empty, so it starts counting labels at 1 again. But older replies on the page may still show `[PERSOON_1]` from before, standing for someone else. So before handing out a label, Waakhond checks whether that label is already visible on the page, and skips it if so. The new person becomes `[PERSOON_2]`, the old reply keeps showing `[PERSOON_1]`, and nobody's data is shown in the wrong place.

### English and Dutch

Everything Waakhond shows exists in both languages, in one small dictionary file (`shared/i18n.ts`); a test checks that no sentence is missing in either language. The setting starts on "auto": a Dutch browser gets Dutch, any other browser gets English. The EN | NL switch in the popup overrides that. The labels the AI sees follow the same choice: `[PERSON_1]` in English, `[PERSOON_1]` in Dutch. If you switch in the middle of a conversation, values that already have a label keep it, so the AI never sees one person under two names.

### The popup

The toolbar popup has the master switch, the "show review before sending" switch, one switch per type of data, and the status of the current tab: how many values Waakhond is holding in memory there, and a button to forget them all.

---

## 4. How the claims are checked

| Claim | How it is checked |
|---|---|
| Finds Dutch personal data accurately | `npm run eval` on 600 labelled texts; CI gate at 95% for structured types |
| The AI only receives placeholders | End-to-end test: what the mock "AI" received contains no real values |
| Real values never enter the page's code | End-to-end test: the page's HTML contains none of the real values after a full round trip |
| Zero network requests | ESLint bans network functions in the source; the popup's CSP blocks connections; the end-to-end test records every request and fails on any outside localhost |
| Works with the sites' editors | End-to-end tests on mock pages built with ProseMirror, the editor both sites use |
| Nothing personal on disk | Only `chrome.storage.local` is used, and only for switches (`shared/settings.ts`) |

## 5. Where it can still go wrong

- **Names it has never seen, without any clue**, especially written in lower case ("katarzyna ben je er?"), are missed. On the held-out texts, 7% of names were missed.
- **A capitalised brand in an @-mention** ("@Coolblue") is replaced as if it were a person. That is the safe direction.
- **After reloading the tab**, older replies show labels instead of real values, because the memory is gone. That is on purpose.
- **Copy buttons** on the chat sites copy the AI's original text, so with labels. That is the safe direction too.
- **Other ways of sending** that a site might add later (voice, file uploads) are not checked. Waakhond only checks typed text in the site's editors.
