# Scoreboard

A private strength, sleep and food log for one person. It runs on Cloudflare's free plan as a full-screen app on an iPhone Home Screen.

There is nothing personal in this repository. What you log lives in your own Cloudflare account, behind a 6-digit passcode you pick the first time you open the app. Your Claude key is entered in the app, kept on the server, and never sent back to the phone.

## How it fits together

| Folder | What it is |
| --- | --- |
| `public/` | The app: plain HTML, CSS and JavaScript with no build step |
| `public/food/` | 418,290 US packaged foods by barcode, from USDA FoodData Central (October 2026, public domain) |
| `public/scan/` | The barcode reader, [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.8 (MIT) |
| `src/index.js` | The server: passcode, saving, the sleep link |
| `src/claude.js` | Every question asked of Claude, and the model prices |
| `src/sleep.js` | Reads Apple Watch sleep sent by an iPhone Shortcut |

Cloudflare deploys this again every time the `main` branch changes.

## Changing it

1. After editing anything in `public/`, run `node tools/version.js` so phones notice there's a new version.
2. `npm install`, then `npm run dev` runs it on your computer.
3. `node test/sleep.test.js` checks the sleep reader.

## Friends

Under Trends, Friends makes a link for someone else. They get their own passcode and their own log at `/f/<ten random letters>/`, kept in a separate database. They can use your Claude key only if you turn that on, up to 40 requests a day.

## Settings you can add in Cloudflare

These are optional, under Settings, Variables and Secrets.

- `PASSCODE`: six digits that replace the passcode, for when it's forgotten.
- `ANTHROPIC_API_KEY`: a Claude key to use instead of the one entered in the app.
