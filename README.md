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

Windows desktop and Android builds are available from their respective build workflows in the repository. Open the repository Actions tab, choose **Build Windows app** or **Build Android APK**, and download the artifact from a successful run. The Windows artifact is an installer; the Android artifact is a debug APK and may require an installation confirmation on the device.

## iOS app

Download the official unsigned iOS app:

**[Download Marks 1.0.2 IPA](https://github.com/tvvrgamesmeta-pixel/Marks/releases/download/1.0.2/Marks-unsigned.ipa)**

The IPA is unsigned. To install it on an iPhone or iPad, import it into **[KSign](https://github.com/ESignLab/KSign)** and sign it using a signing certificate and provisioning profile you are authorized to use. Then install the signed app through KSign.

## Rules and privacy

- [Terms of Service](terms.html)
- [Privacy Policy](privacy.html)
- [Fair Play Rules](fair-play.html)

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
| **Bulwark** | Moves forward one square, or two squares from its starting row if the path is clear. Captures one square diagonally forward. |

All pieces except the Bulwark can capture any opposing piece when the destination square is reachable by that piece's movement rules. Bulwarks keep their special forward movement and diagonal capture.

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

## Security

The production database limits browser-client permissions: clients can read authorized profile and match data, update only their own permitted profile fields, and submit match changes through validated server-side RPCs. The browser client does not receive a Supabase service-role key. See `supabase/secure_marks_client_table_permissions.sql` for the permission hardening migration.

## Supabase configuration

The official hosted version is already configured to connect to its Supabase backend. Players should use the official website or signed iOS app rather than setting up a separate instance.

Never expose a Supabase service-role key or other secret key in browser code.

## Version

The current app version is **1.0.2**.

## License and terms of use

Marks is distributed under the **MIT License**. Anyone who uses, copies, modifies, merges, publishes, distributes, sublicenses, or sells copies of this software must comply with the MIT License.

In particular, you must include the original copyright notice and the MIT permission notice in all copies or substantial portions of the Software. Do not remove or omit these notices when redistributing the project or substantial parts of it.

The MIT License also provides the Software **as is**, without warranty. Read the complete terms in the repository's [LICENSE](LICENSE) file before using or redistributing Marks.
