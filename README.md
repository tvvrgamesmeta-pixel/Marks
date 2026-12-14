<div align="center">
  <img src="icon.svg" alt="Marks app icon" width="128" height="128">
  <h1>Marks</h1>
  <p><strong>A different kind of strategy game.</strong></p>
  <p>
    <a href="https://tvvrgamesmeta-pixel.github.io/Marks/">Play Marks</a>
    ·
    <a href="https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.2/Marks-unsigned.ipa">Download the iOS IPA</a>
  </p>
  <p>Website · iOS · Online multiplayer · Bot matches</p>
</div>

---

## About

Marks is an original turn-based strategy game inspired by the tactical depth of chess, but built around its own board, pieces, movement rules, and victory conditions.

Play against bots with different difficulty levels, or challenge another player online. Earn XP, progress through ranks, and work toward the highest rank: **Godmaster**.

## Play Marks

Play the official hosted version here:

**https://tvvrgamesmeta-pixel.github.io/Marks/**

Open the website in a modern browser. It is designed to work on desktop and mobile.

## Desktop and Android apps

- **[Download Marks for Windows (EXE)](https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.2/Marks.Setup.1.0.2.exe)**
- **[Download Marks for Android (APK)](https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.2/Marks.apk)**

## iOS app

Download the official unsigned iOS app:

**[Download Marks 1.0.2 IPA](https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.2/Marks-unsigned.ipa)**

The IPA is unsigned. To install it on an iPhone or iPad, import it into **[KSign](https://github.com/ESignLab/KSign)** and sign it using a signing certificate and provisioning profile you are authorized to use. Then install the signed app through KSign.

## Rules and privacy

- [Terms of Service](https://tvvrgamesmeta-pixel.github.io/Marks/terms.html)
- [Privacy Policy](https://tvvrgamesmeta-pixel.github.io/Marks/privacy.html)
- [Fair Play Rules](https://tvvrgamesmeta-pixel.github.io/Marks/fair-play.html)

## How Marks works

### The board

- A **9 × 9** square board.
- Two sides: **Red** and **Blue**.
- Each side starts with 25 pieces.
- The starting formation includes a Crown, Guardians, Striders, Weavers, Sparks, and Bulwarks.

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
- Your progression uses **XP** and **Levels**.
- The highest rank is **Godmaster**.
- Active matches support a short reconnect grace period.

## Project structure

- `index.html` — Official website entry point.
- `styles.css` — Interface and board styling.
- `app.js` — Game rules, bots, UI, and client-side multiplayer.
- `assets/` — App artwork, piece artwork, and other static assets.
- `supabase/` — SQL schema, multiplayer functions, and migrations.
- `icon.svg` — Repository and README app icon.

## Supabase configuration

The official hosted version is already configured to connect to its Supabase backend. Players should use the official website or signed iOS app rather than setting up a separate instance.

Never expose a Supabase service-role key or other secret key in browser code.

## Version

The current app version is **1.0.2**.

## License and terms of use

Marks is distributed under the **MIT License**. Anyone who uses, copies, modifies, merges, publishes, distributes, sublicenses, or sells copies of this software must comply with the MIT License.

In particular, you must include the original copyright notice and the MIT permission notice in all copies or substantial portions of the Software. Do not remove or omit these notices when redistributing the project or substantial parts of it.

The MIT License also provides the Software **as is**, without warranty. Read the complete terms in the repository's [LICENSE](LICENSE) file before using or redistributing Marks.


## Force an update (Supabase only)

Marks checks the Supabase release gate at startup and periodically while open. It is **OFF by default**, so testing builds will not force public players to update unless you deliberately enable it.

After the required version is publicly available, run this in the Supabase SQL Editor:

```sql
update public.marks_release_gate
set enabled = true,
    minimum_version = '1.0.4',
    message = 'Please update to the lastest version',
    updated_at = now()
where singleton = true;
```

To turn forced updates back off (for private testing or to stop enforcement):

```sql
update public.marks_release_gate
set enabled = false, updated_at = now()
where singleton = true;
```

The client can only read this setting. Public users cannot change it. Keep enforcement disabled while testing unpublished builds; enable it only after the minimum version is available to everyone.
