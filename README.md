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
  <p><strong>Current release: 1.0.5</strong></p>
</div>

---

## About

Marks is an original turn-based strategy game inspired by the tactical depth of chess, but built around its own board, pieces, movement rules, and victory conditions.

Play against bots with different difficulty levels, or challenge another player online. Earn XP, progress through Levels, and work toward the highest rank: **Godmaster**.

## What's new in 1.0.5

- **Public Christmas theme** — enable the seasonal theme from regular Settings.
- **Christmas piece palettes** — choose Evergreen, Cranberry, Winter, or Gold.
- **Piece skins** — choose from Classic, Candy, Ice, Gold, Pine, Obsidian, and Cranberry.
- **Password recovery improvements** — updated account recovery flow with secure recovery links. Keep recovery links private; anyone who has one may be able to use it to access the account.
- **Version compatibility** — online match actions enforce a minimum supported client version to help prevent outdated clients from joining.
- **Release updates** — updated version information and platform download builds.

Beta-only features remain restricted to authorized testers. The Christmas theme and seasonal piece options are public.

## Play Marks

Play the official hosted version:

**https://tvvrgamesmeta-pixel.github.io/Marks/**

Open the website in a modern browser. It is designed to work on desktop and mobile.

## Downloads — 1.0.5

Download the platform build directly:

- **Windows (.exe):** [Marks-1.0.5.exe](https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.5/Marks-1.0.5.exe)
- **Android (.apk):** [Marks-1.0.5.apk](https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.5/Marks-1.0.5.apk)
- **iOS (.ipa):** [Marks-1.0.5.ipa](https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.5/Marks-1.0.5.ipa)

The iOS IPA is unsigned. Installing it requires signing it with a certificate and provisioning profile you are authorized to use.

You can also find release notes and older builds on the **[GitHub Releases page](https://github.com/tvvrgamesmeta-pixel/Marks/releases)**.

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
- Match reviews and Marks Academy provide ways to study completed games and practice tactics.
- Bot matches include match clocks.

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

The 1.0.5 client checks the Supabase release gate at startup and periodically while open. The current minimum supported version is **1.0.5**. When enforcement is enabled, online match actions from older clients that include the version checker are rejected.

**Important:** older builds released before the checker was added cannot receive this check retroactively. They must be updated manually. The gate setting is controlled by the project owner through the Supabase SQL Editor; public clients can only read it.

## Version

The current app version is **1.0.5**.

## License and terms of use

Marks is distributed under the **MIT License**. Anyone who uses, copies, modifies, merges, publishes, distributes, sublicenses, or sells copies of this software must comply with the MIT License.

In particular, you must include the original copyright notice and the MIT permission notice in all copies or substantial portions of the Software. Do not remove or omit these notices when redistributing the project or substantial parts of it.

The MIT License also provides the Software **as is**, without warranty. Read the complete terms in the repository's [LICENSE](LICENSE) file before using or redistributing Marks.
