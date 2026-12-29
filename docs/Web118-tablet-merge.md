# Web118 tablet merge guide

**Base** `origin/main` at [3dbd10c96f257b9c0e25d31aa699f6dba297a986](https://github.com/gongzhenao02-eng/Chicken201/commit/3dbd10c96f257b9c0e25d31aa699f6dba297a986) in `gongzhenao02-eng/Chicken201`. The iPad and Campus Functional Retest dated 28 December 2026 used this same revision. Its pages 2–6 identify IPAD-01 through IPAD-05. Page 7 describes the meeting-to-calendar handoff and page 9 lists the previous tabs.

**Review `codex/web118-cleanup` as one change.** Keep the three code commits together in the order shown. The documentation commits follow them. Earlier worktrees, including the NPC and Arcade edits, are separate. Run `git diff --name-status 3dbd10c..HEAD` on this branch for the full file list and `git show <commit> -- <path>` to review an individual change.

| Commit | Changes and source of truth | Direct checks |
| --- | --- | --- |
| [`72b18db`](https://github.com/gongzhenao02-eng/Chicken201/commit/72b18dbc3d8d13833837d5228a63177ff25c4349) · IPAD-02/03 | [Community source](../frontend-preview/community-app112.js) implements one post editor, local record migration, Profile editing, one inbox and project-room routing. [Preview styles](../frontend-preview/index.html), [translations](../dku-online/design/community112.js) and [tablet styles](../dku-online/src/native87/tablet/apps.css) support these views. | [Feed and Profile](../tests/native/tablet-feed.cjs), [conversations](../tests/native/tablet-conversations.cjs) |
| [`29c07aa`](https://github.com/gongzhenao02-eng/Chicken201/commit/29c07aa35fedf86afe5af746600c0c760b831e6a) · IPAD-04/05 | [Hub handoff and contextual links](../dku-online/hub/hub.js), [Boards](../dku-online/hub/forums.js), [Exchange](../dku-online/hub/exchange115.js), [trails](../dku-online/hub/trails.js) and [route planner](../dku-online/hub/atlas114.js). Swap calls `draw(true)` to retain zoom and pan while reversing the route. | [English and Chinese Hub tests](../tests/native/v87/tablet-hub118.cjs), [service paths](../tests/native/v87/services92.cjs) |
| [`7b99556`](https://github.com/gongzhenao02-eng/Chicken201/commit/7b995563d28ba6e8ac2bfc3c69b7fed371c1afe9) · IPAD-01/04 | [Registry](../dku-online/src/native87/tablet/registry.mjs), [OS routing](../dku-online/src/native87/tablet/os.mjs), [world hooks](../dku-online/src/native87/main.ts), [bookmark translation](../dku-online/social-hub.js), [gesture entry](../dku-online/runway.js), [Journal dock](../server/src/main/resources/static/journal/life.js), [calendar](../dku-online/src/native/community/schedule.js) and [Web packaging](../tools/native/package.py). | [Route and Back tests](../tests/native/tablet-routes.cjs), [full tablet](../tests/native/tablet.cjs), [combined server](../tests/native/v87/combined91.py) |

## App-by-app comparison

The counts below come from `AppRegistry` in [the initial iPad push b04d17c](https://github.com/gongzhenao02-eng/Chicken201/blob/b04d17c7a50875fe48224cda42579e441a0df346/dku-online/src/native87/tablet/registry.mjs), [V105 db9d895](https://github.com/gongzhenao02-eng/Chicken201/blob/db9d895620e07a5c11b51de7fda7fbfdd64981d9/dku-online/src/native87/tablet/registry.mjs), [the integration at 0b1b805](https://github.com/gongzhenao02-eng/Chicken201/blob/0b1b8059e9650eddcf663ab79be4c36da0b88ed4/dku-online/src/native87/tablet/registry.mjs), [restored V117 06ab6de](https://github.com/gongzhenao02-eng/Chicken201/blob/06ab6de32ec12dda585ba9576414e5e2eac194ab/dku-online/src/native87/tablet/registry.mjs), [V117.11-03 ce376c5](https://github.com/gongzhenao02-eng/Chicken201/blob/ce376c58c6060e8c699f35ded28fe32a23e311fa/dku-online/src/native87/tablet/registry.mjs), [Orientation 9fc732d](https://github.com/gongzhenao02-eng/Chicken201/blob/9fc732dfbc48eb0256a2da0eb580778d43ec088d/dku-online/src/native87/tablet/registry.mjs) and [the tested main branch](https://github.com/gongzhenao02-eng/Chicken201/blob/3dbd10c96f257b9c0e25d31aa699f6dba297a986/dku-online/src/native87/tablet/registry.mjs).

The iPad and V105 registries matched. The integration and restored V117 registries also matched. V117.11-03 added Music. Orientation added Night forum. The subsequent main branch kept that roster. Counts include Live campus when a server is available. A one-section app draws no tab bar.

| App | V104/105 | Restored V117 | Web118 base | Now | Where to find the retained tools |
| --- | ---: | ---: | ---: | ---: | --- |
| Campus Map | 3 | 6 | 6 | 2 | Campus and Wayfinding. Wayfinding opens Walk in 3D, Trails and Campus tours. The standalone model preview stays at `world.html`. |
| Explore | 3 | 4 | 5 | 3 | Feed, Boards and Night forum. Feed has search and topic selectors. Boards opens campus Q&A, recruitment, lost property and saved external links. Night forum still launches the Orientation story. |
| Messages | 2 | 3 | 3 | 1 | One inbox with Direct, Clubs and Projects filters. Project threads open the matching workspace. Campus updates move to Journal → Notices. |
| Calendar | 1 | 2 | 2 | 1 | One timeline for reservations, personal plans, project deadlines, room plans and Journal records. Open a guest item to edit the corresponding plan. |
| Events | 2 | 3 | 3 | 2 | Discover and Meet up. The live events action appears when connected. Calendar also links to Find a time. |
| Projects | 1 | 1 | 1 | 1 | Same workspaces for rooms, tasks, people and files. Incoming links identify project and room. |
| Professors | 1 | 1 | 1 | 1 | Retained the directory, search, evidence, ranking and profile views. |
| Services | 5 | 6 | 6 | 2 | Resources → Nearby services opens the native finder. Rooms → Study spaces → Group study retains the study tools. |
| Market | 1 | 1 | 1 | 1 | One marketplace. Listing storage and actions stay independent. |
| Clubs | 4 | 4 | 4 | 1 | Directory with favorites and Club booths. Multiplayer is available from Journal and campus tours. |
| Journal | 7 | 7 | 7 | 3 | Journal, Notices and conditional Live campus. Today, Letters, Tasks and Walks are actions in Journal. Notices opens campus updates. |
| Guides | 1 | 1 | 1 | 1 | NPC settings, schedules and guidance stay available. |
| Profile | 4 | 4 | 4 | 3 | Profile, Account and Character. Previous sample activities appear in Profile only if present. |
| Studio | 1 | 1 | 1 | 1 | The existing camera and character tools remain. |
| Music | 0 | 0 | 1 | 1 | Courtyard Echoes remains available. |
| Settings | 4 | 4 | 4 | 3 | General, Environment and Help. The former Overview opened the same tour panel as Map. |
| **Total** | **40** | **48** | **50** | **27** | **16 destinations, 26 sections without Live campus.** |

## Conflict resolution

- In `registry.mjs`, add a distinct app or peer section once. Use `withTools` for contextual views. Settings reads the same registry. Preserve `welcome121`, `soundtrack`, the Dock keys and existing app IDs.
- In `os.mjs`, keep `deepLink`, `services`, `visitDocument` and `goBack` together. Only the active same-origin frame can request a handoff. Back follows contextual visits and Home clears that trail. The parent retains individual documents, scroll positions and open forms. Hub standalone keeps its navigation.
- In `main.ts`, merge the changes to `openLink`, the Journal, Study and Events panels, and the initial `?app=` dispatch. Keep the other branch's world, NPC, asset and gameplay edits. The older positional tab indices for Messages, Profile and Map no longer identify valid destinations.
- In `community-app112.js`, preserve `migrateNotes`, `migratePosts`, `migrateProfile`, `importConversations`, `conversationId`, `viewProject`, `syncSocial` and the `dku:context` listener. Merge edits at the function level. This file also holds the other team's map, faculty and event inputs.
- `social.html`, `campus-space.html`, `rooms.html` and `profile.html` are compatibility pages. Keep their shared redirect script. For example, `social.html?tab=space` and `social.html?tab=posts` open Explore, `rooms.html?room=rally` opens the club thread and `social.html#space/atlas` opens the Mapping project. The physical campus location ID `point:south-gate-space` and old save keys stay valid. Older standalone source assets remain for prior builds. Web118 packaging excludes their retired scripts and skins.
- Regenerate `dku-online/native/`, `build/native/`, the Hub bundles, offline hashes, `design/words.js`, `pond.json` and the service indexes from the merged sources. The commits contain no generated geometry, catalog or release binaries. Preserve the build's matching server and Web revisions.

### Additional checks for the integration build

- [Windows launcher](../Start-DKU-OS.cmd) looks for the Web118 JAR first and falls back to V117. Confirm that the Web118 JAR exists before running acceptance tests.
- The [Portable builder](../tools/native/portable87/build.py) still targets V117 and copies files retired in the Web118 archive. Keep the Web118 ZIP and combined JAR checks separate from Portable release testing.
- Check a route opened from Rooms, then choose Trails → Campus map. The explicit map link can drop the destination query and open the default map. The tablet Back button is the tested way to resume that route. The separate Swap test covers zoom, pan and search while reversing a route.

## Data boundaries

The import runs on the original browser origin. A different port, host or browser profile has its own storage. The old stores remain available for recovery. Local feed and profile metadata use `dku-social-v3`. Attachments use IndexedDB `dku-social-photos`. Old sources include `dku-social-posts-v1`, `dku-social-hearts-v1`, `dku-runway-v1`, `dku-profile-v1` and `quad-channels-v1`. The import flags prevent deleted posts from returning. The four old weekday-only sample activities have no calendar dates and remain a read-only list.

Local direct messages and project files stay on the device. Authenticated campus channels and Exchange use the existing Spring permissions and sessions. Calendar reads the guest agenda and the account-specific room-plan namespace. Signed-in agenda data is cleared on pause. No production data, server schema or user account was changed.

## Reproduce and verify

Use the Web118 dependencies in the [project README](../README.md). Run the following from the repository root.

```sh
python tools/native/build.py --v118
python tools/native/package.py --v118 --web-only
node dku-online/server.mjs
```

Set `TABLET_URL` to the local server's `/native/?lang=en` route for the full tablet and calendar tests. Set `CHROME` to the local Chromium executable when Playwright needs it. See [DKU OS](DKU-OS.md) for combined JAR packaging. The local `DKU-Campus-118.jar` was compiled with JDK 25 and requires Java 25. For a browser-only preview, use the Web ZIP with Node.js.

| Verified locally | Evidence |
| --- | --- |
| All 16 destinations, switching, drafts, scroll retention, Night forum, calendar conflicts, room and project links, Dock, Escape and return to campus | `tests/native/tablet.cjs` in Chromium with software WebGL |
| Legacy bookmark mapping, Back, room-to-map and calendar-to-meeting handoffs | `tests/native/tablet-routes.cjs` with the real tablet modules and a substitute world. Also opened the former Space bookmark and desktop Chats link in the full WebGL build. |
| Feed import retry, photo reload, post editing and deletion, export, profile migration, chats, unread flags, project-room navigation and drafts | `tablet-feed.cjs` and `tablet-conversations.cjs` in `tests/native/` |
| Calendar account changes, bilingual Hub layouts, saved boards, room plans, meeting handoff, preserved 200% zoom and panning | `tablet-calendar.cjs`, `v87/tablet-hub118.cjs`, `v87/services92.cjs` and `v87/meetup114.cjs` |
| Source and packaged community match, bilingual catalog, 31 public routes, live Journal, offline service cache, guest and account isolation | `integration76.mjs`, `v87/bilingual112.mjs`, `v87/combined91.py`, `tablet-combined.cjs` and `v87/desk114.py` with `desk116.cjs` |
| Real HTTP exchange replies, permissions, logout, reminders, RSVP and waitlists | `v87/eventflow114.py` with `community116.cjs`, `eventflow114.cjs` and `exchange115.cjs` on disposable local Spring/H2 accounts |

Physical iPad Safari, the full walk-through of every campus activity, remote delivery of local messages and shared project files, and separate Lite and portable distributions were outside this verification.

## GitHub and offline bundle references

The four original bundle commits and their GitHub counterparts have identical Git file trees at each step. GitHub generated different commit metadata. The subsequent GitHub documentation update adds these references. **Use one history only.** If the offline bundle was already applied, compare the resulting files before integrating this branch to avoid replaying the same changes.

| Change | GitHub commit | Offline bundle | Matching Git tree |
| --- | --- | --- | --- |
| Community and conversations | [`72b18db`](https://github.com/gongzhenao02-eng/Chicken201/commit/72b18dbc3d8d13833837d5228a63177ff25c4349) | `8789131` | `b3069deeb3ee55d5dd87681ab6aba17fd1296cb8` |
| Hub and map | [`29c07aa`](https://github.com/gongzhenao02-eng/Chicken201/commit/29c07aa35fedf86afe5af746600c0c760b831e6a) | `36feafd` | `0c71207ea4cfdc1b89b0f3170ef0326342e256dd` |
| Tablet, bookmarks and packaging | [`7b99556`](https://github.com/gongzhenao02-eng/Chicken201/commit/7b995563d28ba6e8ac2bfc3c69b7fed371c1afe9) | `d75467d` | `4cceb573573c9d612d144a6b2cd2c42f5692b5bf` |
| App comparison and team documentation | [`36fd1cf`](https://github.com/gongzhenao02-eng/Chicken201/commit/36fd1cfee255d0b82d38e681d3afd06e364b3149) | `c5c979e` | `755c499c149f1c78602009cbce0c06fdafcf567e` |

## Review the offline bundle

For offline review only, run these commands from a checkout containing the base commit and the original bundle. They leave the current branch unchanged.

```sh
git bundle verify DKU-Web118-tablet.bundle
git fetch ./DKU-Web118-tablet.bundle refs/heads/codex/web118-cleanup
git diff --stat 3dbd10c FETCH_HEAD
```
