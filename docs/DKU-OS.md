# DKU OS for Web118

See [Web118 tablet changes and merge guide](Web118-tablet-merge.md) for the current route table, data migration, historical revisions and verification. The inventory below records the pre-consolidation surfaces.

## Inventory before migration

The Python builder overlays `src/native87` on `src/native`, strips TypeScript with Node, generates the integrated community from `frontend-preview/index.html`, and hashes public offline assets. The standard Web launchers use `/native/`. The Node and combined Spring launchers open the tablet on ordinary root visits. Journal bookmarks, native deep links and the gesture entry at `?view=desktop` remain available. Java Desktop and Godot are separate clients.

| Entry or module | Functionality to preserve | Tablet destination |
| --- | --- | --- |
| Community home | Interactive model, pan, zoom, reset, overview, local avatar placement, building details and event bubbles, eight native targets and three-floor AB tour | Campus Map |
| Native map, scenes and travel | Wayfinding and search, walking routes, pins, track and campus circuit, seating, 24 interiors, doors, arrival, AB stops and tours, lookouts and seasonal album | Campus Map and the world |
| Community search | Masonry posts, topics, search, people, clubs, public profiles, follow, compose with image and importance, like, save, comments and sharing | Explore |
| Community inbox | Direct, club and project conversations, unread, pins, search, new threads, replies and history | Messages |
| Community planner | Personal and official listings, posting events, detail, reservations, conflict checks, personal plans, day, week and month views | Events and Calendar |
| Community workspaces | Project switcher, members, task creation, assignment and completion, rooms, posts, file upload and download | Projects |
| Faculty directory | Search, discipline, rank sorting and paging, source evidence, individual profiles, public summaries and student evaluation categories. The packaged version uses the seed and is read-only. Only standalone HTTP mode tries the optional professor API. | Professors |
| Community profile | Display name, posts, saved items, appearance themes, services and world links | Profile |
| Native resources | Nine groups, 157 resources, 14 guides, finder, study and booking links, saved places | Services |
| Native today, overview and community | Campus notices, letters, activity feed, student groups and clubs, booths, live journal links, pond multiplayer and help | Journal, Events, Clubs and Settings |
| Native journal | Plans, saved places, tasks, progress, stamps, passport, walks and diary | Journal |
| NPC Director | Nearby conversation, memory, schedules, guide selection, routes, editor and JSON import | Guides and the world |
| Native identity and character | Local guest and locked players, cloud binding, transfers, export/import, account, wardrobe, actions, pose, photo and postcard | Profile and Studio |
| Native preferences | Language, display resolution, accessibility, audio, controls, season, lighting and weather | Settings |
| V104 hub | Service search, room selection, plans, conflict detection, calendar export and booking handoff, notices, forum directory, custom boards, club directory and favorites | Services, Journal, Explore and Clubs |
| V104 campus | Doors, four gallery entrances, 19 works, painter conversations and sky unlock, eight residence halls, platform stories, AB meetings, seasonal comparisons | World and contextual panels |
| Original posts and rooms | Post history and export, people, friends and direct messages, activities and live channel integrations | Explore and Messages |
| Original local profile and World | Bio, interests, activities, overhead map, model preview and links | Profile and Campus Map |
| Camp Market | Search, categories, availability, item detail, listing creation, editing, sold and deletion | Market |
| Gesture entry and auxiliary tools | South Gate chapters, mobile swipes, model review, 2.5D walk, character lab and NPC editor | Retained direct routes and contextual tools |

## Data and access boundaries

* Community state uses `dku-social-v3`, the frontend style key and project IndexedDB. Explore, Profile and Messages import previous local records on the same origin. Market retains its own storage. The offline examples never imply a server registration or real message.
* Native saves, character data, NPC imports and memory use the existing save and identity modules. Keep the same origin to access an existing browser profile.
* Spring Boot uses Flyway V1–V10 for H2 or PostgreSQL. The session, CSRF, role checks, account blocking, login/logout, language, player binding, import preview/apply/undo, images and private archives belong to the server.
* Spring journal routes retain today, people, map, library, services, reminders, calendar and iCal, notices, events and enrolment, organizers, hosts, clubs, channels, threads, read state, reports, moderation, official publishing, entrance review, legacy and desktop drafts. Server-only operations stay behind their existing permissions. Room updates use SSE and multiplayer uses pond tickets and WebSocket. The static launch has no Spring session.
* Static standalone routes, query links, journal hashes, the offline worker, model tools, server API paths, saves, database schemas, desktop build and Godot simulation remain independent of the tablet lifecycle.


## Operating the tablet

The Web118 comparison starts at Chicken201 main `3dbd10c`. The launcher includes 15 grid apps and a default dock with six shortcuts. Settings stays in the dock. Calendar has a date icon and Events uses a ticket. The 95% housing, black bezel, aluminum rim, corner radius and button relief are adjustable in tablet/registry.mjs. Use Campus or Escape on the launcher to put the device away. Click DKU OS or press Escape in the world to raise it. In an app, click the four squares or the bottom indicator to return home. The in-world HUD, navigation keys and nearby guide interactions remain available when the tablet is down.

The combined server opens at /native/ and the live Journal tab appears when the existing hosts API responds. The static build runs without the Spring session. Room plans are local until submitted through the original booking flow. Original online guide chat still requires the dedicated, configured localhost launcher and the player's opt-in. Local conversations and personal memories work without that service. The additional NPC dialogue and timetable features came from the local expansion checkout.

## Development

The tablet sources are under dku-online/src/native87/tablet. Add launcher entries and tabs in registry.mjs and provide artwork in icons.mjs. The settings export controls geometry, rotation, animation timing, blur, dimming and covered rendering frequency. shell.mjs owns the frame, launcher, dock and controller. os.mjs owns application selection, isolated same-origin documents, the shared native panel, and the bridge to the running world. The world keeps its existing save and navigation systems. A visible tablet pauses normal travel and limits settled background rendering to five frames per second. Asset streaming continues during startup.

The community, market, hub and journal documents are created on demand. Returning to a document preserves its DOM, scroll, dialogs and drafts. Native tools share the world renderer and restore navigation, searches and scroll via the existing panel state. Identity changes clear the native history. No database migration is required.

The packaged server uses the JDK that runs the packaging script. V117 was built with Java 21. The Java source also compiles against Maven's declared Java 17 target. Start-DKU-OS.cmd launches the combined server on loopback port 8105. Its default file database lives in var/campus in this working directory. A different working directory or browser origin has separate data.

Build with Python and Node using the repository's Web118 prerequisites.

    python tools/native/build.py --v118
    python tools/native/package.py --v118 --web-only
    node dku-online/server.mjs

The Playwright test tests/native/tablet.cjs accepts TABLET_URL, CAPTURES and CHROME. Use a clean browser context when testing reservations and edits. For combined builds, package server/pom.xml, then run tests/letters/package.py with INCLUDE_GAME set to build/native/release/DKU-Web-118.zip, JOURNAL_OUTPUT set to build/native/release and JOURNAL_NAME set to DKU-Campus-118.jar. Set DKU_TEST_JAR to the resulting path and run tests/native/v87/combined91.py to verify the JAR on an isolated H2 database.

## App navigation and loading

Click the title in the toolbar to switch directly to another app. In Settings, search by preference, section or app name. A listing can open an individual tab or pin the app to the Dock. Optional pins are stored under dku.os.dock.v1. The Studio shortcut can be unpinned. Settings always stays on the Dock.

## Calendar and sharing

Events lists local and sample opportunities and links to the live campus panel. Calendar displays reserved events, local schedule items, unfinished project deadlines, library room plans and the connected Journal agenda. Use the day, week and month controls, select a date, or toggle a source in the sidebar. An event opens its reservation details. Project deadlines and room plans open the owning apps. Room plans still require the original booking handoff.

Calendar reads dku-social-v3 and dku.hub.roomPlans.v1. In the connected campus it checks /api/me, then reads /api/agenda for signed-in users or dku.agenda15.guest for guests. Signed-in entries stay in memory and clear on pause. A delayed campus connection refreshes Calendar in place. Local demo edits stay on the device. Changes to live records go through the original Journal screens and permissions.

Every app offers a toolbar Share action. Select text or use the current heading, review the text and choose a destination for a new draft. The AppRegistry receive field identifies supported destinations. The source app is excluded. Copy text is available for other inputs. This never automatically posts or sends anything.

Explore starts with an aligned photo grid and remembers the selected grid or masonry view on this device. Titles, author links and reactions sit beneath the photo. Open a post to read the full image, caption and comments together. The left and right arrow keys move within the active results when the comment input is unfocused. Unsent comments stay with each post for the life of the frame. Profile offers a post archive export. Imported posts can be managed in the current feed. Press Ctrl+K or Command+K inside Explore to select the search field. Projects opens on the general channel. Switch projects using the picture icons or choose a channel from its list. Unsent drafts are separate per project and room and last for the lifetime of the open app. Existing posts and tasks retain their original persistence.

The reference patterns come from [Instagram Search](https://srt.facebook.com/help/instagram/1482378711987121), [Discord server and channel navigation](https://support.discord.com/hc/en-us/articles/360034842871-How-do-I-join-a-Server) and [Settings on iPad](https://support.apple.com/guide/ipad/find-settings-ipadba23b9b4/ipados). DKU supplies the imagery, content and actions.

The source preview stays self-contained. tools/native/community.py packages its embedded photos as independent JPEGs, with separate scripts for the map mesh and faculty directory. The standalone community opens with both datasets. Individual frames load only what their entry screen uses. tests/native/integration76.mjs reconstructs the original source from the packaged files and checks their offline hashes.

### Local launch measurement

tests/native/tablet-launch.cjs measures the interval between creating a community frame and the first animation frame after main content layout. Each of five Chromium contexts loads the six apps in the order below, with the service worker disabled. These figures exclude OS animation and campus startup. They do not measure complete image decoding, real network latency or sustained frame rates.

| App | Original | First tablet update | Before Calendar split |
| --- | ---: | ---: | ---: |
| Explore | 179 ms | 75 ms | 72 ms |
| Projects | 79 ms | 50 ms | 59 ms |
| Messages | 81 ms | 39 ms | 30 ms |
| Events | 111 ms | 65 ms | 64 ms |
| Profile | 83 ms | 31 ms | 30 ms |
| Professors | 81 ms | 37 ms | 41 ms |

The community boot script now requests the tablet stylesheet alongside the entry script. Reactions update the affected controls in place, except when changing the membership of the Saved view. Timings vary by run. The raw samples are in build/before-launch.log, build/after-launch.log and build/refined-launch.log.

## V104 verification

- The combined Chromium run created 65 PNGs under build/calendar-screenshots, including all 15 applications, the closed campus, compact layouts and live journal. The full interaction log is build/calendar-apps.log.
- tests/native/tablet.cjs exercises navigation, desktop coverage, saved scroll, filtered reader navigation, per-post drafts, text-only publishing from Profile, post interactions, group chat and drafts, weekly timetable, event conflicts, reservations, projects, faculty lookup, resource search, club favorites, room plans, market, profile edits and map links.
- tests/native/tablet-calendar.cjs uses simulated authenticated and guest responses to verify connection ordering, cancelled entries and data isolation. The main tablet test uses the running server to check reservations, cancellation, conflicts, text sharing and room and task links.
- tests/native/tablet-combined.cjs verifies the root redirect, guide routing, continued use of the original 3D canvas, and live journal. Set DKU_ORIGIN to use another local combined server.
- The NPC director, life, retargeting, browser, server and actor tests exercise memory, the timetable, 130 scheduled stops, route spacing, editor, player isolation and opt-in chat with a simulated provider. No external AI questions were sent.
- Additional checks covered offline updates, saves, navigation, AB, travel, gallery, platform, residences, stories and the combined server's 31 public routes. Maven packaged the backend and reported no Maven test sources.
- Browser checks used an isolated local guest. Privileged publishing, real multi-user sessions, external reservations, hosted AI replies and sustained hardware frame rates were outside the verified coverage.
