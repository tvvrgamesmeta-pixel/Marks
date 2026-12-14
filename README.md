<div align="center">
  <img src="icon.svg" alt="Marks app icon" width="128" height="128">
  <h1>Marks</h1>
  <p><strong>A different kind of strategy game.</strong></p>
  <p>
    <a href="https://tvvrgamesmeta-pixel.github.io/Marks/">Play Marks</a>
    ·
    <a href="https://github.com/tvvrgamesmeta-pixel/Marks/releases">All releases</a>
  </p>
  <p>Website · iOS · Android · Windows · Online multiplayer · Bot matches</p>
  <p><strong>Current release: 1.0.4</strong></p>
</div>

---

## About

Marks is an original turn-based strategy game inspired by the tactical depth of chess, but built around its own board, pieces, movement rules, and victory conditions.

Play against bots with different difficulty levels, or challenge another player online. Earn XP, progress through Levels, and work toward the highest rank: **Godmaster**.

## What's new in 1.0.4

Version 1.0.4 adds training and match-study features, audio feedback, and a remotely controlled release gate.

- **Marks Academy** — access coaching, tactical training, and completed bot-match reviews.
- **Position coaching** — get guidance about captures, Crown safety, and possible victory plans.
- **Tactical puzzle** — practice spotting a Bulwark capture.
- **Bot match reviews** — review completed local bot games with Marks move labels: Masterstroke, Strong Mark, and Steady Move. These labels are lightweight annotations, not a full engine evaluation.
- **Crown's Escape** — in bot matches, a threatened Crown must move when it has a legal escape. The bot also prioritizes escaping a threatened Crown. This rule is currently enforced for local bot matches, not online multiplayer.
- **Sound effects** — optional board audio with a setting to turn it on or off.
- **Bot clocks** — bot matches include a 10-minute clock for each side.
- **Release gate** — version 1.0.4 can check a Supabase setting for a required minimum version. The gate is controlled by the project owner and is not a substitute for updating older app builds that do not contain the checker.

## Play Marks

Play the official hosted version:

**https://tvvrgamesmeta-pixel.github.io/Marks/**

Open the website in a modern browser. It is designed to work on desktop and mobile.

## Downloads

Find available builds and release notes on the **[GitHub Releases page](https://github.com/tvvrgamesmeta-pixel/Marks/releases)**.

Available app targets include:

- **Windows** — installer (.exe)
- **Android** — APK
- **iOS** — unsigned IPA

The iOS IPA is unsigned. Installing it requires signing it with a certificate and provisioning profile you are authorized to use.

## Rules and privacy

- [Terms of Service](https://tvvrgamesmeta-pixel.github.io/Marks/terms.html)
- [Privacy Policy](https://tvvrgamesmeta-pixel.github.io/Marks/privacy.html)
- [Fair Play Rules](https://tvvrgamesmeta-pixel.github.io/Marks/fair-play.html)

## How Marks works

### The board

- A **9 × 9** square board.
- Two sides: **Red** and **Blue**.
- Each side starts with 25 pieces.
- Each side has a Crown, Guardians, Striders, Weavers, Sparks, and Bulwarks.

### Pieces and movement

| Piece | Movement |
| --- | --- |
| **Crown** | One square in any direction. |
| **Guardian** | One square in any direction. |
| **Strider** | One or two squares horizontally or vertically. It cannot jump over an occupied square. |
| **Weaver** | Exactly two squares diagonally. |
| **Spark** | An L-shaped move: two squares along one axis and one along the other. |
| **Bulwark** | Moves forward one square, or two squares from its starting row if the path is clear. Captures diagonally forward only when the target is an enemy Bulwark. Reaching the far rank promotes it to any piece except the Crown. |

All non-Bulwark pieces can capture any opposing piece when the destination square is reachable by that piece's movement rules. Bulwarks can capture only enemy Bulwarks. When a Bulwark reaches the opponent's back rank, choose Guardian, Strider, Weaver, Spark, or Bulwark as its promotion; the Crown is not a valid choice.

### Ways to win

Marks has six victory conditions:

1. **Crown Capture** — Capture the opposing Crown.
2. **Bulwark Break** — Remove all nine opposing Bulwarks and all four opposing Guardians.
3. **Corner Control** — Occupy all four board corners at the same time.
4. **Breakthrough** — Get at least four of your Bulwarks onto the opponent's back rank at the same time.
5. **Material Supremacy** — Reduce the opponent to three pieces or fewer.
6. **Crown's Circle** — Occupy all three available squares directly beside the opposing Crown.

## Multiplayer and progression

- Online matches use **Supabase** for player accounts, match state, and multiplayer moves.
- Bot matches support multiple difficulty levels.
- Progression uses **XP** and **Levels**.
- The highest rank is **Godmaster**.
- Active matches support a short reconnect grace period.

## Project structure

- **index.html** — Official website entry point.
- **styles.css** — Interface and board styling.
- **app.js** — Game rules, bots, UI, and client-side multiplayer.
- **assets/** — App artwork, piece artwork, and other static assets.
- **supabase/** — SQL schema, multiplayer functions, and migrations.
- **icon.svg** — Repository and README app icon.

## Supabase configuration

The official hosted version is configured to connect to its Supabase backend. Players should use the official website or app builds rather than setting up a separate instance.

Never expose a Supabase service-role key or other secret key in browser code.

### Release gate

The 1.0.4 client checks the Supabase release gate at startup and periodically while open. The current minimum version is **1.0.4**. When enforcement is enabled, clients that include the checker and report a lower version are shown the configured update message.

**Important:** older builds that were released before the checker was added (including 1.0.2) cannot receive this check retroactively. They must be updated manually. The gate setting is controlled by the project owner through the Supabase SQL Editor; public clients can only read it.

## Version

The current app version is **1.0.4**.

## License and terms of use

Marks is distributed under the **MIT License**. Anyone who uses, copies, modifies, merges, publishes, distributes, sublicenses, or sells copies of this software must comply with the MIT License.

In particular, you must include the original copyright notice and the MIT permission notice in all copies or substantial portions of the Software. Do not remove or omit these notices when redistributing the project or substantial parts of it.

The MIT License also provides the Software **as is**, without warranty. Read the complete terms in the repository's [LICENSE](LICENSE) file before using or redistributing Marks.
