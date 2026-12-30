<p align="center"><img src=".github/icon.png" width="96" alt="BunkerBugle"></p>

# BunkerBugle

**Need-to-know basis, now opt-in.**

A daily newspaper with one word of every headline blacked out. Guess the word to declassify the story, or just read the front page.

## The daily edition

- Up to eight stories from four desks: World (BBC News), Tech (Ars Technica), Crypto (CoinDesk) and Money (CNBC). The settings turn a desk off.
- Every file has one hidden word and three words to choose from. The keys 1, 2 and 3 work too.
- **Front page** shows the whole edition. **Just read** opens everything without points.
- After an edition there is an extra one while there is news left.
- Stories about death, violence and disaster are never a guess. A word list finds them and prints them openly. It knows English words only and can miss some.

## Points

- A right word pays 100 points times the chain, up to 5. A wrong word breaks the chain.
- All words of an edition right pays 500 more.
- Your clearance rises from Public to Eyes only at 45,000 points.

## Phone and PC

- **Android**: a bubble over other apps shows how many files are left, and its ring fills with the edition. Tap it to open the paper. A reminder comes at 19:00 while files are still censored.
- **Windows**: a small tab in a corner of the screen shows the same number and unfolds into the page.
- Pair them in the settings with a code, and both share the same editions, points and desks. The link is encrypted, and the relay between them stores nothing.
- Both apps read the four feeds directly. There is no account and no server.

## Build

| App | Needs | Command |
|---|---|---|
| Windows | .NET SDK 9 or newer | `dotnet publish -c Release -o bin/out` in `windows` |
| Android | Android Studio | `build.bat` in `android` |

`Controls\Run BunkerBugle.bat` starts the Windows app. Without it, the page opens in the browser, and [Node](https://nodejs.org) fetches the headlines.

| File | What it holds |
|---|---|
| `logic.js` | Editions, hidden words, points and merging, without any screen code |
| `feeds.js`, `fetch.js` | The feeds and how to read them, and the fetcher for the browser |
| `sync.js`, `sync.html`, `qr.js` | The encrypted link between the PC and the phone, and its pairing code |
| `kit.js` | Storage, Undo, settings, test lab and pairing |
| `app.js` | The paper, the rubber stamp and the front page |
| `gl.js`, `fx.js`, `audio.js` | The 3D renderer, the particles and the sound |

`node --test` runs the tests.

## License

MIT. Made by [Antreas Kouloumis](https://www.antreaskouloumis.com).
