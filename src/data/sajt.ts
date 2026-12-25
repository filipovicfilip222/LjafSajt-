import type { Ikona } from "./ikone";

/** Adresa na kojoj sajt stvarno živi. Danas ljaf.rs preusmerava na www. */
export const ADRESA = "https://www.ljaf.rs";

export const KICK = "https://kick.com/ljaf";

export type Mreza = { ime: string; opis: string; znak: string; ikona: Ikona; url: string };

/** Redosled ovde je redosled karata na sajtu. */
export const MREZE: Mreza[] = [
  { ime: "Kick", opis: "Strim uživo", znak: "K", ikona: "kick", url: KICK },
  { ime: "YouTube", opis: "@ljaaaf", znak: "Y", ikona: "youtube", url: "https://www.youtube.com/@ljaaaf" },
  { ime: "Instagram", opis: "@ljaaaf", znak: "I", ikona: "instagram", url: "https://www.instagram.com/ljaaaf/" },
  { ime: "TikTok", opis: "@ljaaaf", znak: "T", ikona: "tiktok", url: "https://www.tiktok.com/@ljaaaf" },
  { ime: "Discord", opis: "Uđi na server", znak: "D", ikona: "discord", url: "https://discord.com/invite/S97MbdT2cN" },
  { ime: "X", opis: "@ljaaaf", znak: "X", ikona: "x", url: "https://x.com/ljaaaf" },
];

/** Glavni prekidač: false sklanja ceo deo sa partnerima. */
export const PARTNERI_UKLJUCENI = true;

export type Partner = { ime: string; opis: string; dugme: string; url: string; ukljucen: boolean };

/** Svaki partner može i pojedinačno da se ugasi: ukljucen: false. */
export const PARTNERI: Partner[] = [
  {
    ime: "TheBetBuff",
    opis: "Telegram grupa za tipovanje sportskih događaja",
    dugme: "Uđi u grupu",
    url: "https://t.me/thebetbuff",
    ukljucen: true,
  },
  {
    ime: "CSGO-SKINS",
    opis: "$0.50 za početak i +10% na depozit",
    dugme: "Poseti sajt",
    url: "https://csgo-skins.com/?ref=LJAF",
    ukljucen: true,
  },
  {
    ime: "PirateSwap",
    opis: "+35% na depozit preko ovog linka",
    dugme: "Poseti sajt",
    url: "https://pirateswap.com/?ref=ljaf",
    ukljucen: true,
  },
];

export const AUTOR = { ime: "Filip Filipović", url: "https://www.instagram.com/cofi.filipovicc/" };
