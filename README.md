# ljaf.rs

Zvanični sajt Veljka Karanovića Ljafa. Next.js 16, React 19, three.js, bez drugih biblioteka za izgled i animaciju.

```bash
npm install
npm run dev        # http://localhost:3000, ?demo=uzivo prikazuje stanje "uživo"
npm run build
```

## Šta se gde menja

| Šta | Gde |
|---|---|
| Linkovi, mreže, partneri, autor | `src/data/sajt.ts` |
| Gašenje svih partnera | `PARTNERI_UKLJUCENI = false` |
| Gašenje jednog partnera | `ukljucen: false` kod njega |
| Status uživo sa Kicka | `KICK_CLIENT_ID` i `KICK_CLIENT_SECRET` u Vercelu; upisuje ih `node scripts/kick-kljucevi.mjs` |
| Adresa sajta za Google | `ADRESA` u `src/data/sajt.ts` |

## Kako radi

- **Loading** (`Scena.tsx`): kontura pika se crta prema stvarnom učitavanju, pa je na istom mestu zameni 3D model. Druga poseta u istoj sesiji preskače crtanje.
- **3D** (`src/lib/scene.ts`): jedan model od oko 160 KB, svetla se prave u pregledaču. Rezolucija se sama spušta ako uređaj ne stiže, a crtanje staje dok karte pokrivaju ekran.
- **Manje pokreta** (`src/lib/mirno.ts`): ko u sistemu ugasi animacije dobija miran raspored bez uranjanja, ali i pravi 3D pik koji može da zavrti. Crta se samo dok se vrti.
- **Bez 3D-a**: štednja podataka, stariji pregledač ili pad WebGL-a daju isti sajt sa crtežom. Radi i bez JavaScript-a.
- **Partneri**: `src/data/sajt.ts` (prekidač za sve i `ukljucen` za svakog posebno), logoi su u `public/partneri/`.
- **Model**: pravi se iz `scripts/model/logo.png`. U tom folderu, redom: `node trace.mjs`, `mkdir out && python bake.py out`, `node assets.mjs`. Treba `npm i --no-save sharp potrace` i `pip install numpy scipy scikit-image shapely triangle pillow svgpathtools`. Menja se samo kad se menja logo.
