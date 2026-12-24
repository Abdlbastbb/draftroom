// Pull the live champion roster from Riot's public Data Dragon CDN.
// League of Legends and Riot Games are trademarks of Riot Games, Inc.
// This project is not endorsed by Riot Games.
import { writeFileSync } from "node:fs";

const versions = await (await fetch("https://ddragon.leagueoflegends.com/api/versions.json")).json();
const version = versions[0];
const raw = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`)).json();

const champions = Object.values(raw.data).map((c) => ({
  id: Number(c.key),
  key: c.id,
  name: c.name,
  tags: c.tags,
}));

champions.sort((a, b) => a.name.localeCompare(b.name));
writeFileSync(new URL("../src/data/champions.json", import.meta.url), JSON.stringify({ version, champions }, null, 2));
console.log(`wrote ${champions.length} champions from patch ${version}`);
