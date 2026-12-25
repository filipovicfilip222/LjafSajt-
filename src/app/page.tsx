import Karte from "@/components/Karte";
import Scena from "@/components/Scena";
import { KickDugme, Status } from "@/components/Uzivo";
import { Mreza, Pik, Potpis, Simboli } from "@/components/Znak";
import { AUTOR, KICK, PARTNERI, PARTNERI_UKLJUCENI } from "@/data/sajt";

export default function Strana() {
  const partneri = PARTNERI_UKLJUCENI ? PARTNERI.filter((p) => p.ukljucen) : [];
  return (
    <>
      <a className="preskoci" href="#mreze">
        Preskoči na mreže
      </a>
      <Simboli />
      <Scena />

      <header className="zaglavlje">
        <span>Veljko Karanović</span>
        <Status />
        <nav aria-label="Na strani">
          <a href="#mreze">Mreže</a>
          {partneri.length > 0 && <a href="#partneri">Partneri</a>}
        </nav>
      </header>

      <main>
        <section id="vrh">
          <div className="studio" />
          <div className="kadar">
            <div className="uvod">
              <h1>
                <Potpis className="potpis" />
                <span className="samo-citac">Ljaf, Veljko Karanović</span>
              </h1>
              <p>CS2 i WoW, uživo na Kicku.</p>
              <div className="akcije">
                <a className="dugme" href={KICK} target="_blank" rel="noopener">
                  <Mreza ime="kick" />
                  <KickDugme mirno="Gledaj na Kicku" />
                </a>
                <a className="veza" href="#mreze">
                  Sve mreže
                </a>
              </div>
            </div>
            <div className="slot">
              <Pik className="crtez" />
              <span className="savet" aria-hidden>
                Zavrti me
              </span>
            </div>
          </div>
        </section>

        <div className="sto">
          <section id="mreze">
            <h2>Izvuci kartu</h2>
            <Karte />
          </section>

          {partneri.length > 0 && (
            <section id="partneri">
              <div className="oznaka">
                <h2>Partneri</h2>
                <p>
                  <strong>Reklama, 18+</strong>
                </p>
                <p>
                  Ovo su partnerski linkovi i Ljaf od njih može imati proviziju. Važe uslovi svakog sajta. Klađenje i
                  otvaranje kutija mogu da izazovu zavisnost.
                </p>
              </div>
              <ul>
                {partneri.map((p) => (
                  <li key={p.ime}>
                    <a href={p.url} target="_blank" rel="sponsored noopener">
                      <b>{p.ime}</b>
                      <span>{p.opis}</span>
                      <em>
                        {p.dugme} <i aria-hidden>↗</i>
                      </em>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>

      <footer id="kraj">
        <div className="slot">
          <Pik className="crtez" />
        </div>
        <div className="odjava">
          <p className="veliko">Vidimo se na strimu.</p>
          <a className="dugme svetlo" href={KICK} target="_blank" rel="noopener">
            <Mreza ime="kick" />
            <KickDugme mirno="Zaprati na Kicku" />
          </a>
        </div>
        <div className="sitno">
          <span>© {new Date().getFullYear()} Veljko Karanović Ljaf</span>
          <span>
            Izrada i dizajn:{" "}
            <a href={AUTOR.url} target="_blank" rel="noopener author">
              {AUTOR.ime}
            </a>
          </span>
        </div>
      </footer>
    </>
  );
}
