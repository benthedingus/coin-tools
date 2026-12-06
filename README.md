# coin tools

A small directory of free, open-source crypto tools that run in your browser.

No accounts. No tracking. No ads. No backend. Just static files you can open, read, and host yourself.

## tools

- **SeedPatch** (`tools/seedpatch/`) - BIP39 seed phrase checker + last-word finder
- **BIP39 Word Lookup** (`tools/wordlist-lookup/`) - search the BIP39 English wordlist by word/number
- **Address QR Maker** (`tools/qr/`) - turn a crypto address (or any text) into a downloadable QR code
- **Donation Widget Builder** (`tools/donation-embed/`) - make a copy-paste BTC/XMR donation box for your website
- **Bitcoin Payment Link** (`tools/bip21/`) - build a BIP21 `bitcoin:` URI with amount/label/message + QR
- **Sats Converter** (`tools/sats-converter/`) - convert between sats, BTC, and fiat (manual price, no API)
- **Fee Estimator** (`tools/fee-estimator/`) - estimate Bitcoin tx vbytes and fee
- **Address / URI Inspector** (`tools/uri-inspector/`) - basic BTC/XMR address and BIP21 URI format checks

## how to use

1. Open `index.html` in a browser.
2. Pick a tool.

If a tool handles sensitive info (like a seed phrase), save the page/folder and use it offline on a computer you trust.

## run locally (optional)

```sh
python -m http.server 8000
# then open http://localhost:8000
```

## notes

- Everything is client-side. There are no external dependencies.
- The QR generator is a small built-in implementation (no CDN). Always test-scan a QR before posting/printing it.
- This is a personal-style tool hub, not a company product. Read the code before trusting it with anything important.

## donations

If any of this was useful, you can leave a tip:

- **BTC:** `15MMb621Kmkwv1Y6YkBztZW21QYradkKSb`
- **XMR:** `45vCAwDeXLLB3j8LBy9tWQLAQNzSohrBhDcZJUBsvtbQ9xnQDGCv9bM7Wz6JSMNw1EThb88PxxU42f5XvxqB9Vor7st7qic`

## license

MIT
