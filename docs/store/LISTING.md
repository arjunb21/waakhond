# Chrome Web Store submission

Everything needed to fill in the Chrome Web Store developer dashboard, field by field.
Checked against Google's documentation on 1 December 2026 (developer.chrome.com/docs/webstore).

## Package
- Upload: `release/waakhond-1.0.0.zip` (build it with `npm run package`). `manifest.json` is at the root of the ZIP.
- Name and summary come from the manifest (`_locales/en` and `_locales/nl`); they cannot be edited in the dashboard.

## Store listing tab

| Field | Value |
|---|---|
| Language | English (add Dutch as a localized listing) |
| Category | Privacy & Security (if not offered: Tools) |
| Store icon | `docs/store/store-icon-128.png` (96×96 artwork, 16 px transparent padding) |
| Screenshots | `docs/store/screenshot-1-review.png`, `-2-restore.png`, `-3-popup.png`, `-4-languages.png` (1280×800) |
| Small promo tile | `docs/store/promo-small-440x280.png` |
| Marquee promo tile | `docs/store/promo-marquee-1400x560.png` (optional) |
| Homepage URL | https://github.com/arjunb21/waakhond |
| Support URL | https://github.com/arjunb21/waakhond/issues |
| Mature content | No |

### Description (English)

```text
Waakhond keeps your personal data out of ChatGPT and Claude.

Before your message is sent, Waakhond finds Dutch personal data in it and replaces each item with a placeholder such as [PERSON_1] or [BSN_1]. The AI answers using the placeholders, and Waakhond shows the real values again on your screen. The AI provider never receives them.

WHAT IT FINDS
• Names, including initials and Dutch surname particles (van, de, ter...)
• BSN (citizen service number), checked with the official elfproef
• IBAN bank account numbers, checked with mod-97
• Email addresses and Dutch phone numbers
• Postcodes and street addresses
• Dates of birth

HOW IT WORKS
1. You press Enter or Send on chatgpt.com or claude.ai.
2. Waakhond shows what it will replace. Untick anything you want to keep, send the original for this one message, or go back.
3. The message is sent with placeholders only.
4. In the reply, the real values are shown again, marked with a dotted underline.

PRIVATE BY DESIGN
• 100% local: no servers, no accounts, no analytics, no network requests.
• One permission: storage, for your settings. Runs only on chatgpt.com and claude.ai.
• The link between placeholders and real values lives only in the memory of that tab and disappears when you close it.
• Open source (MIT): https://github.com/arjunb21/waakhond

LANGUAGES
English and Dutch. The placeholders follow your language: [PERSON_1] in English, [PERSOON_1] in Dutch.

LIMITATIONS
Name detection is very good but not perfect: names without any clue, especially written in lower case, can be missed. Only typed text is checked, not files or images. Waakhond is not affiliated with OpenAI or Anthropic.
```

### Description (Dutch, localized listing)

```text
Waakhond houdt je persoonsgegevens buiten ChatGPT en Claude.

Voordat je bericht wordt verstuurd, zoekt Waakhond Nederlandse persoonsgegevens en vervangt elk gegeven door een placeholder zoals [PERSOON_1] of [BSN_1]. De AI antwoordt met de placeholders, en Waakhond laat op jouw scherm de echte waarden weer zien. De AI-aanbieder krijgt ze nooit.

WAT HET VINDT
• Namen, ook met voorletters en tussenvoegsels (van, de, ter...)
• BSN, gecontroleerd met de elfproef
• IBAN-rekeningnummers, gecontroleerd met mod-97
• E-mailadressen en Nederlandse telefoonnummers
• Postcodes en adressen
• Geboortedatums

ZO WERKT HET
1. Je drukt op Enter of Verzenden op chatgpt.com of claude.ai.
2. Waakhond laat zien wat het vervangt. Vink uit wat je wilt houden, verstuur dit ene bericht origineel, of ga terug.
3. Het bericht gaat weg met alleen placeholders.
4. In het antwoord zie je de echte waarden terug, met een gestippelde onderstreping.

PRIVACY VOOROP
• 100% lokaal: geen servers, geen account, geen analytics, geen netwerkverzoeken.
• Eén toestemming: opslag, voor je instellingen. Werkt alleen op chatgpt.com en claude.ai.
• De koppeling tussen placeholders en echte waarden staat alleen in het geheugen van dat tabblad en verdwijnt als je het sluit.
• Open source (MIT): https://github.com/arjunb21/waakhond

TALEN
Nederlands en Engels. De placeholders volgen je taal: [PERSOON_1] in het Nederlands, [PERSON_1] in het Engels.

BEPERKINGEN
Namen herkennen gaat heel goed maar niet foutloos: namen zonder enige aanwijzing, vooral in kleine letters, kunnen worden gemist. Alleen getypte tekst wordt gecontroleerd, geen bestanden of afbeeldingen. Waakhond is niet verbonden aan OpenAI of Anthropic.
```

## Privacy practices tab

**Single purpose**

```text
Waakhond replaces Dutch personal data in messages typed into ChatGPT and Claude with placeholders before they are sent, and shows the real values again in the replies, entirely on the user's device.
```

**Permission justifications**

| Permission | Justification |
|---|---|
| `storage` | Stores the user's settings (on/off, which data types to replace, whether to show the review step, language) in chrome.storage.local. No personal data is ever stored. |
| Host permission / content scripts (`chatgpt.com`, `chat.openai.com`, `claude.ai`) | The content script must read the message the user is about to send on these three sites to find personal data and replace it before sending, and must read the AI's reply to show the real values again. It runs on no other website and makes no network requests. |

**Remote code:** No, I am not using remote code. (All code is in the package; Manifest V3.)

**Data usage.** Google counts local processing as handling user data, so disclose it:
- Tick **Personally identifiable information** (names, addresses, email addresses, ID numbers found in the user's messages).
- Tick **Website content** (the text of the message being sent and of the AI's reply).
- Leave all other categories unticked.
- Tick all three certifications: data is not sold or transferred to third parties outside the approved use cases; not used or transferred for purposes unrelated to the single purpose; not used or transferred to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://arjunb21.github.io/waakhond/privacy.html

## Distribution tab
- Payments: free.
- Visibility: Public.
- Regions: all regions.

## Test instructions (for the reviewer)

```text
No account is needed. Open https://chatgpt.com (works logged out). Type: "Hi Sanne, my BSN is 111222333" and press Enter. The Waakhond review panel appears and lists the name and BSN with their placeholders. Press "Replace and send": ChatGPT receives "Hi [PERSON_1], my BSN is [BSN_1]". In the reply and in the sent message, the real values are shown again with a dotted underline. The toolbar popup switches data types on or off and changes the language (EN | NL). All test data is synthetic.
```
