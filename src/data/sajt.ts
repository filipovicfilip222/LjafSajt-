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

export type Partner = {
  ime: string;
  opis: string;
  dugme: string;
  url: string;
  /** Logo iz public/partneri; udeo = širina logoa u odnosu na pločicu, da sva tri deluju jednako veliko. */
  logo: { src: string; w: number; h: number; udeo: number };
  ukljucen: boolean;
};

/** Svaki partner može i pojedinačno da se ugasi: ukljucen: false. */
export const PARTNERI: Partner[] = [
  {
    ime: "TheBetBuff",
    opis: "Telegram grupa za tipovanje sportskih događaja",
    dugme: "Uđi u grupu",
    url: "https://t.me/thebetbuff",
    logo: { src: "/partneri/thebetbuff.svg", w: 541, h: 68, udeo: 0.8 },
    ukljucen: true,
  },
  {
    ime: "CSGO-SKINS",
    opis: "$0.50 za početak i +10% na depozit",
    dugme: "Poseti sajt",
    url: "https://csgo-skins.com/?ref=LJAF",
    logo: { src: "/partneri/csgo-skins.svg", w: 602, h: 316, udeo: 0.48 },
    ukljucen: true,
  },
  {
    ime: "PirateSwap",
    opis: "+35% na depozit preko ovog linka",
    dugme: "Poseti sajt",
    url: "https://pirateswap.com/?ref=ljaf",
    logo: { src: "/partneri/pirateswap.svg", w: 487, h: 137, udeo: 0.68 },
    ukljucen: true,
  },
];

export const AUTOR = { ime: "Filip Filipović", url: "https://www.instagram.com/cofi.filipovicc/" };
