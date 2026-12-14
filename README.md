# Marks

Marks is an original turn-based strategy game for the web and iOS. It uses its own board, pieces, movement rules, and victory conditions.

## Rules
- 7 × 7 board.
- Each side has 10 marks: one Crown, three Striders, three Weavers, and three Sparks.
- Crown: one square in any direction.
- Strider: up to two squares horizontally or vertically; cannot jump.
- Weaver: jumps exactly two squares diagonally.
- Spark: moves in an L shape (two squares on one axis, one on the other).
- Capture the opposing Crown, or occupy at least four of the nine central squares after your move, to win.

## Run locally
Serve this folder with a static web server, e.g. python3 -m http.server 8080, then open http://localhost:8080.

## Supabase setup
1. Create a Supabase project.
2. Run supabase/schema.sql in the SQL Editor.
3. Put the project URL and anon/public key in the constants at the top of app.js.
5. Enable Email + Password authentication and enable Realtime for `marks_matches` (the original schema adds it to the publication).
6. Deploy the site with GitHub Pages.

The multiplayer RPC checks match membership and turn order. For public ranked competition, move complete rule validation into trusted server-side code before relying on client-submitted board states.

## Unsigned iOS IPA
Run Actions → Build unsigned iOS IPA → Run workflow. Download the Marks-unsigned-ipa artifact when the run completes. The IPA is unsigned and cannot be installed directly without a suitable signing/install process.

## Progression
Wins against bots grant XP. Ranks: Starter (0), Challenger (100), Expert (500), Master (1,500), Godmaster (5,000).
