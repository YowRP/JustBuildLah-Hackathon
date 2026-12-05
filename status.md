# Convinience Lah status

## Group journey map prototype

The [tested five-person demo](https://github.com/YowRP/JustBuildLah-Hackathon/tree/codex/convinience-lah) is the base for this preview branch. It includes private invitations and replies, the locked craft with a cheaper dinner, five approvals, and the Exit A travel handoff.

- The prototype shows participant-station and meetup markers on OneMap. The sample planner supports selection, visibility toggles, fitting the map to visible journeys, sample departure guidance, and directions links.
- The linked meetup shows the viewer's own starting station. Other friends' stations require an explicit per-meetup sharing choice and a shared-data integration. Exact addresses are outside the current prototype.
- Verified route geometry requires a OneMap routing token and an agreed date passed from the outing. The prototype labels routes and fares as unavailable when the provider does not return them. Sample routes are never drawn as real paths.
- The separate local map preview uses read-only rehearsal data, so it cannot create invite links. On the Mac hosting that preview, use [the sample planner](http://127.0.0.1:3322/#sample) to try the map. Use [the integrated local rehearsal](http://127.0.0.1:3321/) for the linked outing flow.
- This branch is for review. Production deployment has not changed.
