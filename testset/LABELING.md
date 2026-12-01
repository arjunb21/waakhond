# Labelling guide

Every text in the test set is **synthetic**. No real person's data appears anywhere.
Names are random combinations from common-name lists, numbers are randomly generated
(BSNs and IBANs are generated so that their checksums are valid), email addresses
use reserved `example.*` domains.

Each record is one line of JSON:

```json
{"id": "gen-0001", "split": "dev", "kind": "email", "text": "...",
 "entities": [{"type": "PERSOON", "start": 6, "end": 17, "text": "Sanne Jansen"}]}
```

`start` is inclusive and `end` is exclusive (JavaScript `slice` semantics), counted in
UTF-16 code units, so `text.slice(start, end) === entity.text` always holds.

## Types and span rules

| Type | What is labelled | Span |
|---|---|---|
| `PERSOON` | A person's name: full name, first name alone, surname alone, initials + surname | First names, initials, tussenvoegsels (`van`, `de`, `van der`, ...) and surname. **Not** the title or salutation (`meneer`, `mevrouw`, `dhr.`, `mw.`, `de heer`, `Beste`, `Dr.`). Each mention is labelled separately. |
| `BSN` | A burgerservicenummer that passes the elfproef | The number as written, including any dots or spaces inside it. Not the word "BSN". |
| `IBAN` | A bank account number in IBAN form that passes mod-97 | As written, including spaces. |
| `EMAIL` | Any email address | The address only. |
| `TELEFOON` | Any Dutch phone number (mobile or landline) | As written, including `+31`, `0031`, `(0)`, spaces and dashes. Not the word "tel:". |
| `POSTCODE` | A Dutch postcode | `1234 AB` or `1234AB` only. No house number, no city. |
| `ADRES` | A street name with a house number | Street name + number + addition (`Kerkstraat 12`, `Laan van Meerdervoort 120-B`, `Prinsengracht 263 hs`). No postcode, no city. |
| `GEBOORTEDATUM` | A date that the context says is a date of birth | The date only (`12-03-1987`, `12 maart 1987`). Other dates are **not** labelled. |

## Labelled for every owner

Phone numbers, email addresses, addresses and postcodes are labelled even when they
belong to a company. The detector cannot tell the difference, and for privacy it is
safer to treat them all as personal.

## Never labelled (hard negatives)

- Company names, city names, product names
- Dates that are not dates of birth (meetings, invoices, deadlines)
- Order, invoice, customer, case and article numbers, even when they have 9 or 10 digits
- 9-digit numbers that fail the elfproef
- Prices and amounts (`€ 1.234,56`), KvK numbers, BTW numbers
- Ordinary words that are also surnames: `de bakker`, `een visser`, `de boer`, `de smid`
- Words that are also first names, used as ordinary words (`een roos`, `de fleur`)
