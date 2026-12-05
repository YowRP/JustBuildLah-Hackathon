import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
const assets = {};
for (const filename of await readdir("dist/assets")) {
  const kind = filename.endsWith(".js") ? "text/javascript" : "text/css";
  assets["/assets/" + filename] = [kind, await readFile("dist/assets/" + filename, "utf8")];
}
assets["/"] = ["text/html; charset=utf-8", await readFile("dist/index.html", "utf8")];
assets["/travel"] = assets["/"];
const routes = (await readFile("worker/routes.js", "utf8")).replace("export async function", "async function");
const travelConditions = await readFile("worker/travel-conditions.js", "utf8");
const outing = await readFile("worker/outing-review.js", "utf8");
const engine = (await readFile("src/demo/engine.js", "utf8")).replace(/^export (const|function) /gm, "$1 ");
const groupJourney = await readFile("worker/group-journey.js", "utf8");
const journeyPoints = JSON.parse(await readFile("src/convinience/journeyPoints.json", "utf8"));
await mkdir("dist/server", { recursive: true });
await writeFile("dist/server/index.js", [engine, routes, outing, travelConditions, groupJourney, "const journeyPoints = " + JSON.stringify(journeyPoints) + ";"].join("\n") + "\nconst assets = " + JSON.stringify(assets) + `;
export default { async fetch(request, env) {
  const path = new URL(request.url).pathname;
  if (path === "/api/group-journey") return groupJourney(request, env);
  if (path === "/api/bus-191-arrivals") return bus191Arrivals(request, env);
  if (path === "/api/travel-conditions") return liveTravelConditions(request, env);
  if (path.startsWith("/api/shared/")) {
    try { return await sharedMeetups(request, env.DB); }
    catch { return json({error:"Shared meetup service is temporarily unavailable."},503); }
  }
  const asset = assets[path];
  if (!Array.isArray(asset)) return new Response("Not found", {status:404});
  return new Response(asset[1], {headers:{"Content-Type":asset[0],"Referrer-Policy":"no-referrer"}});
}};
`);
