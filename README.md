<p align="center"><img src=".github/icon.png" width="96" alt="BunkerBugle"></p>

# BunkerBugle

**Need-to-know basis, now opt-in.**

The CEOs have locked themselves in bunkers, and you are the whistleblower who tapped the lines they think are secure. BunkerBugle is a daily newspaper with one word of every headline blacked out. Decode the word, write your take, and connect the stories with red string.

## The daily edition

- Up to eight stories from four desks: World (BBC News), Tech (Ars Technica), Crypto (CoinDesk) and Money (CNBC). The settings turn a desk off.
- Every file has one hidden word and three words to choose from. The keys 1, 2 and 3 work too.
- **Front page** shows the whole edition. **Just read** opens everything for a little pay.
- After an edition there is an extra one while there is news left.
- Stories about death, violence and disaster are never a guess. A word list finds them and prints them openly. It knows English words only and can miss some.

## Leaks

| Action | Leaks |
|---|---|
| Decode a word | 100, times the chain, up to 5 |
| Decode a whole edition | 500 |
| Only read a story | 20 |
| Write your take on it | 50 |
| Pass a take or a theory on | 100 |
| Connect two stories and say why | 200 |
| Name a theory of three stories or more | 1,000 |
| A theory that comes true | 2,500 |

- A wrong word breaks the chain. Three in one edition and your line is traced: no extra edition for the rest of the day.
- Your clearance rises from Public to Eyes only at 45,000 leaks, which opens the hatch.

## The board

- Tap two stories and say why they belong together. A red string connects them. The board suggests nothing, because the thinking is the game.
- When a later headline touches both ends of a string, the app asks whether you called it. A yes marks the theory Vindicated.
- Only you see your theories until you pass one on. What leaves the app says "theory, unproven" and links its sources.
- Stories about death and disaster never pay and never go on the board.

## The Whistleblower

Tap the Whistleblower at the top for the streak, the year, the wardrobe and the achievements.

- **Daily goal:** finish an edition, decoded or only read. Every day you reach it, your streak grows by one.
- **Radio Silence:** a freeze for 8,000 leaks. It covers a missed day by itself, or you set it ahead for a holiday. You start with one, every tenth streak day adds one, and you can hold three.
- **Streak rewards:** 10 days bring the Fingerless Gloves, 100 the Golden Bugle, 365 the Moon Relay and 1,000 Your Statue in the City Square. Nothing buys them.
- **Wardrobe:** coats, masks, bugles and antennas.
- **Achievements:** five, each with leaks and one thing to wear.

## Phone and PC

- **Android**: a bubble over other apps shows how many files are left, and its ring fills with the edition. Tap it to open the paper. A reminder comes at 19:00 while files are still censored.
- **Windows**: a small tab in a corner of the screen shows the same number and unfolds into the page.
- Pair them in the settings with a code, and both share the same editions, leaks, strings and desks. The link is encrypted, and the relay between them stores nothing.
- Both apps read the four feeds directly. There is no account and no server.

## Build

| App | Needs | Command |
|---|---|---|
| Windows | .NET SDK 9 or newer | `dotnet publish -c Release -o bin/out` in `windows` |
| Android | Android Studio | `build.bat` in `android` |

`Controls\Run BunkerBugle.bat` starts the Windows app. Without it, the page opens in the browser, and [Node](https://nodejs.org) fetches the headlines.

| File | What it holds |
|---|---|
| `logic.js` | Editions, hidden words, leaks and merging, without any screen code |
| `board.js` | Takes, red strings and theories, without any screen code |
| `game.js`, `play.js`, `doll.js` | What all VitaGrade apps share: streak, freezes, heat map, wallet and achievements, the window that shows them, and the 3D character |
| `hero.js` | The Whistleblower, the wardrobe and the achievements |
| `feeds.js`, `fetch.js` | The feeds and how to read them, and the fetcher for the browser |
| `sync.js`, `sync.html`, `qr.js` | The encrypted link between the PC and the phone, and its pairing code |
| `kit.js` | Storage, Undo, settings, test lab and pairing |
| `app.js` | The paper, the rubber stamp and the front page |
| `gl.js`, `fx.js`, `audio.js` | The 3D renderer, the particles and the sound |

`node --test` runs the tests.

## In the hub

[VitaGrade](https://github.com/AntreasKouloumis/VitaGrade) puts the bubbles or tabs of all its apps into one. While it is on, BunkerBugle's own bubble or tab stays away and opens from the hub instead. On Windows its page then opens inside the hub's window. Turn the hub off and it comes back.

## License

MIT. Made by [Antreas Kouloumis](https://www.antreaskouloumis.com).
