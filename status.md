# Convinience Lah status

## Meetup-only preview

The planner opens directly to the regular linked meetup form. Create guest links, private replies, meetup recommendations and confirmation, and the travel view are available. The craft-and-dinner demo picker and review screens were removed. Previously confirmed demo links still open their confirmed meetup and travel details.

## Group journey map prototype

The [tested five-person demo](https://github.com/YowRP/JustBuildLah-Hackathon/tree/codex/convinience-lah) is the base for this preview branch. It includes private invitations and replies, the locked craft with a cheaper dinner, five approvals, and the Exit A travel handoff.

- The prototype shows participant-station and meetup markers on OneMap. The sample planner supports selection, visibility toggles, fitting the map to visible journeys, sample departure guidance, and directions links.
- The linked meetup shows the viewer's own starting station. Other friends' stations require an explicit per-meetup sharing choice and a shared-data integration. Exact addresses are outside the current prototype.
- Verified route geometry requires a OneMap routing token and an agreed date passed from the outing. The prototype labels routes and fares as unavailable when the provider does not return them. Sample routes are never drawn as real paths.
- On the Mac hosting the local review, use [the meetup-only planner](http://127.0.0.1:3322/) to create test guest links, or [the sample planner](http://127.0.0.1:3322/#sample) to try the map. The preview uses an isolated local database; its invite links are for browser testing on that Mac.
- This branch is for review. Production deployment has not changed.
