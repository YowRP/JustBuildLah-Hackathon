# Convinience Lah

A group meetup planner for Singapore. Share a meetup link, collect each person's availability, starting MRT station and preferences, and agree on a venue and time. The travel view shows estimated arrivals, recommended departure times, maps, weather and a sample MRT disruption with a backup route. Supported MRT examples include station-by-station instructions and Google Maps links for each leg.

[Open the hosted demo](https://convinience-meetup.aiden0410y.chatgpt.site/)

## Try the demo

1. Create a meetup and open a guest link in another tab or device.
2. Submit the guest's station, availability, place preference and budget.
3. Return to the host view, find a recommendation and confirm it.
4. Open **Group arrivals** to see the shared ETAs and **Leave by** times. In the travel view, open **Disruption demo and sample routes** to try a backup route.

The planner uses sample venues and journey durations. The OneMap destination view, official NEA weather and Google Maps directions are separate from the schematic route simulation. In-app LTA conditions require a server-side `LTA_DATAMALL_ACCOUNT_KEY`. The full detour is available through directions links. The in-app route drawing is schematic, and automatic bus and LRT rerouting are outside the current implementation. The current app confirms one meetup venue and time. The **Craft and dinner · demo** plan adds a two-stop sample itinerary and approval by all participants for the current version.

## Build from source

Use Node.js 22 or newer.

```sh
npm ci
npm run build:worker
```

The build generates the client and the Cloudflare Worker entry at `dist/server/index.js`. Host the Worker with a D1 binding named `DB` and apply both SQL migrations in `drizzle/` in order. Supply any LTA account key as a runtime secret. `npm run dev` previews the browser UI and sample planner. The shared invite endpoints require the Worker and D1.

The departure planner aims for a five-minute arrival buffer when a participant's availability allows it. Shared arrival summaries contain names, ETAs and departure recommendations. Exact station and budget submissions are accessible to the host through the current meetup API.

## Five-person outing rehearsal

1. Select **Craft and dinner · demo**, choose a date, and make four guest links.
2. Have each guest enter a private reply. Keep the finish time at 9:15 pm and the cap at S$55 for the scripted path. Choose **Quiet enough to chat** for one guest.
3. On the host page, choose **Draft craft and dinner**, then **Make dinner cheaper, keep the craft**. The sample total changes from S$53.50 to S$46.50 and dinner moves from 8:08 to 8:11 pm. The craft start stays at 6:45 pm.
4. Approve version 2 as the host and each guest. Travel opens after all five approve. The confirmed rendezvous is Dhoby Ghaut MRT Exit A.
