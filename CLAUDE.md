# SurfIt

A low-poly surfing game for phones, played in portrait. Live at [surfit.heavygames.win](https://surfit.heavygames.win).

## Pillars

Not chosen yet. Before the next big feature, propose three to five to Jason and record his picks here. After that, an idea that serves none of them is left out.

## Rules

- Jason is the CEO: he sets direction, plays builds, and says yes or what to change. Claude does all setup and commands.
- One open pull request (PR) per builder, and one thing per PR. Merge and test it before starting the next.
- The Producer (the project's coordinator) names which files each builder owns. Never touch another builder's files.
- Finish one level or mode to final quality before making more content.
- New ideas go on the project's list, not into the open PR.
- There is no separate `live` step yet: merging to `main` puts the game live within minutes. Never merge a game change before Jason says yes.
- In the PR, say what changed, how to try it, what was checked and what was not.
- Before a big update ships, remind Jason to watch one or two new players try it without help.

## Commands

- `npm run dev`: dev server
- `npm run build`: type check and production build. Run it before every PR.
- `npm run smoke`: after a build, loads the game at phone size without a visible browser and fails on errors
- Neither runs on PRs by itself yet, and PRs have no preview link yet.

## Where things live

- `src/game.ts`: scene, wave, player, obstacles, HUD and main loop
- `src/locations.ts`: surf spots. A new spot's colours, sky and light are one more entry here.
- `src/boards.ts`, `src/looks.ts`: board designs and surfer looks
- `src/rig.ts`: how the rigged surfer moves. `src/models.ts`: low-poly models.
- `src/goals.ts`, `src/progress.ts`: goals, stars and saved progress
- `src/assets/`: models, animations and music

## Decisions

Add Jason's lasting design decisions and playtest feedback here, with the date.

- Phone portrait comes first. Check phone size before every PR.
- The board has no tail pad (PR 15).

## Lessons

- PR 15 mixed boards, a new surfer and arm animation, and stayed open 11 days. Split work like that into separate PRs.
- `src/game.ts` is one large file, so two builders will clash there. Split out the part being worked on, or take turns.
