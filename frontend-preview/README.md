# DKU Online frontend preview

This is the standalone Tower Fold browser prototype. Download `index.html` and open it in a browser, or serve this directory with `python3 -m http.server 8080` and open `http://localhost:8080/`.

Includes the campus map, Explore feed, Events, Projects, Messages, and Professor Leaderboard. This is a prototype: sample activity and messages are not live. The leaderboard distinguishes provisional AI ratings from student ratings. No existing DKU Online runtime or backend files were changed.

## Campus integration

The V76 build writes this page to `/native/community.html`. It takes the original page links from the shared campus rules. Use **原社区** to open them and **返回 3D 校园** to return. Activities and messages use local sample data. The integrated directory is read-only. Editing the standalone source keeps the two versions in sync on the next build.
