/* Upisuje Kick ključeve u Vercel: node scripts/kick-kljucevi.mjs
   Pita za Client ID i Client Secret, proveri ih kod Kicka, pa ih sačuva u Vercelu za Production.
   Ključevi se ne ispisuju, ne čuvaju na disku i ne prolaze kroz argumente komandi. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";

const KANAL = "ljaf";
const PROJEKAT = "ljaf-sajt";
const TIM = "fantoms-projects-cc864d9f";
const VERCEL = "vercel@69.10.0";

const cisto = (s) => s.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "").replace(/[^\x21-\x7e]/g, "");

let redovi;
async function pitaj(tekst) {
  process.stdout.write(tekst);
  const ulaz = process.stdin;
  if (!ulaz.isTTY) {
    redovi ??= createInterface({ input: ulaz })[Symbol.asyncIterator]();
    const { value, done } = await redovi.next();
    if (done) process.exit(1);
    process.stdout.write("\n");
    return cisto(value);
  }
  return new Promise((gotovo) => {
    let v = "";
    ulaz.setRawMode(true);
    ulaz.setEncoding("utf8");
    ulaz.resume();
    const stigne = (deo) => {
      if (deo.includes("\x03")) {
        ulaz.setRawMode(false);
        console.log("\nPrekinuto, ništa nije upisano.");
        process.exit(1);
      }
      const kraj = deo.search(/[\r\n]/);
      const novo = kraj < 0 ? deo : deo.slice(0, kraj);
      if (novo === "\x7f" || novo === "\b") v = v.slice(0, -1);
      else v += cisto(novo);
      process.stdout.write(`\r\x1b[2K${tekst}${"*".repeat(Math.min(v.length, 40))}`);
      if (kraj < 0 || !v) return;
      ulaz.off("data", stigne);
      ulaz.setRawMode(false);
      ulaz.pause();
      process.stdout.write("\n");
      gotovo(v);
    };
    ulaz.on("data", stigne);
  });
}

async function proveri(id, tajna) {
  const t = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: tajna }),
  });
  if (!t.ok) return `Kick ne prihvata ove ključeve (${t.status}). Proveri da nisu zamenjeni, pa ih nalepi ponovo.`;
  const { access_token } = await t.json();
  const k = await fetch(`https://api.kick.com/public/v1/channels?slug=${KANAL}`, {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!k.ok) return `Ključevi rade, ali Kick nije vratio kanal (${k.status}). Probaj ponovo za minut.`;
  const uzivo = (await k.json()).data?.[0]?.stream?.is_live;
  if (typeof uzivo !== "boolean") return "Kick je odgovorio drugačije nego što očekujem. Javi Claude-u.";
  console.log(`\n✓ Ključevi rade. Ljaf je trenutno ${uzivo ? "UŽIVO" : "van strima"}.`);
  return null;
}

const npx = join(dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js");
const mesto = mkdtempSync(join(tmpdir(), "ljaf-vercel-"));
function vercel(args, opcije = {}) {
  const sve = ["--yes", VERCEL, ...args];
  const o = { cwd: mesto, stdio: "inherit", ...opcije };
  return existsSync(npx) ? spawnSync(process.execPath, [npx, ...sve], o) : spawnSync("npx", sve, { ...o, shell: true });
}
const stani = (poruka) => {
  console.error(`\n✗ ${poruka}`);
  process.exit(1);
};

console.log("\nNalepi ključeve sa Kicka (desni klik ili Ctrl+V), pa Enter. Vide se samo zvezdice.\n");
let id, tajna;
for (;;) {
  id = await pitaj("Client ID:     ");
  tajna = await pitaj("Client Secret: ");
  const greska = await proveri(id, tajna).catch((e) => `Nema veze sa Kickom: ${e.message}`);
  if (!greska) break;
  console.log(`\n✗ ${greska}\n`);
}

console.log("\nPovezujem se sa Vercelom…");
const ko = vercel(["whoami"], { stdio: ["ignore", "pipe", "pipe"] });
if (ko.status !== 0 || !String(ko.stdout).trim() || /logged out/i.test(`${ko.stdout}${ko.stderr}`)) {
  console.log("Prijavi se na Vercel nalogom koji drži sajt (fantomsystems). Otvoriće se pregledač.\n");
  if (vercel(["login"]).status !== 0) stani("Prijava na Vercel nije uspela. Pokreni komandu ponovo.");
}
if (vercel(["link", "--yes", "--project", PROJEKAT, "--scope", TIM], { stdio: ["ignore", "ignore", "inherit"] }).status !== 0)
  stani(`Ovaj Vercel nalog ne vidi projekat ${PROJEKAT}. Verovatno je pogrešan nalog.`);
for (const [ime, vrednost] of [
  ["KICK_CLIENT_ID", id],
  ["KICK_CLIENT_SECRET", tajna],
]) {
  const r = vercel(["env", "add", ime, "--environment", "production", "--type", "secret", "--force", "--yes", "--scope", TIM], {
    input: vrednost,
    stdio: ["pipe", "ignore", "inherit"],
  });
  if (r.status !== 0) stani(`${ime} nije sačuvan.`);
  console.log(`✓ ${ime} je sačuvan u Vercelu.`);
}
console.log("\nGOTOVO. Vrati se u chat i napiši: Upisao sam ključeve\n");
