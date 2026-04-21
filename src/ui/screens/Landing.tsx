import './Landing.css';

interface LandingProps {
  onHost: () => void;
  onJoin: () => void;
}

export function Landing({ onHost, onJoin }: LandingProps) {
  return (
    <div className="landing">
      <section className="landing__hero">
        <h1 className="landing__title">PocketAvalon</h1>
        <p className="landing__tagline">The Resistance: Avalon in je zak.</p>
        <p className="landing__meta">5–10 spelers · WebRTC · geen account</p>
        <div className="landing__cta">
          <button type="button" className="landing__cta-primary" onClick={onHost}>Start spelen</button>
          <button type="button" className="landing__cta-secondary" onClick={onJoin}>Meedoen met code</button>
        </div>
      </section>

      <section className="landing__how">
        <div className="landing__how-tile">
          <h3>1. Jij opent de app</h3>
          <p>Eén speler host het spel op zijn of haar telefoon.</p>
        </div>
        <div className="landing__how-tile">
          <h3>2. Vrienden joinen</h3>
          <p>Scan de QR-code of typ de 6-lettercode in.</p>
        </div>
        <div className="landing__how-tile">
          <h3>3. De app runt de tafel</h3>
          <p>Rollen, stemmen, quests — alles loopt via de app.</p>
        </div>
      </section>

      <section className="landing__faq">
        <h2>Veelgestelde vragen</h2>

        <details className="landing__faq-item">
          <summary className="landing__faq-q">Is dit een officieel spel?</summary>
          <div className="landing__faq-a">
            Nee. PocketAvalon is een gratis fan-gemaakte digitale begeleider voor <em>The Resistance: Avalon</em> (Indie Boards &amp; Cards). Het spel zelf, de rollen en de regels zijn van de originele maker. Deze app vervangt alleen de kaarten en fiches — je koopt het bordspel zelf.
          </div>
        </details>

        <details className="landing__faq-item">
          <summary className="landing__faq-q">Wie host mijn data?</summary>
          <div className="landing__faq-a">
            Niemand. Alle spellogica draait tussen de telefoons zelf via WebRTC. Er is geen server die je rol, stem of chat opslaat. Voor verbinding gebruiken we publieke BitTorrent-trackers — die zien alleen dat je een peer bent, niet wat je doet.
          </div>
        </details>

        <details className="landing__faq-item">
          <summary className="landing__faq-q">Waarom ziet de host alle rollen?</summary>
          <div className="landing__faq-a">
            Eerlijk: omdat de host autoritatief is, staan alle rollen tijdelijk lokaal op hun telefoon. Een technisch handige host zou in DevTools kunnen kijken. Dit spel is bedoeld voor vrienden die elkaar vertrouwen — niet tegen een moedwillig speler. Een toekomstige versie kan dit met cryptografie afdichten.
          </div>
        </details>

        <details className="landing__faq-item">
          <summary className="landing__faq-q">Wat als de host wegvalt?</summary>
          <div className="landing__faq-a">
            Dan neemt automatisch de huidige leider het host-schap over en het spel gaat door. Valt iemand midden in een stemming weg? Hun stem wordt automatisch als &quot;verwerp&quot; geteld zodat jullie niet blijven hangen.
          </div>
        </details>

        <details className="landing__faq-item">
          <summary className="landing__faq-q">Werkt het offline?</summary>
          <div className="landing__faq-a">
            De app is installeerbaar als PWA en werkt offline voor de basisschermen. Maar: een spel tussen echte telefoons vereist internet voor het WebRTC-signaal. Eenmaal verbonden is de verbinding peer-to-peer, niet internet-afhankelijk voor elke actie.
          </div>
        </details>

        <details className="landing__faq-item">
          <summary className="landing__faq-q">Op welke apparaten werkt het?</summary>
          <div className="landing__faq-a">
            Moderne browsers op iOS, Android, Mac en Windows. Chrome, Safari, Firefox, Edge allemaal prima. Een recent besturingssysteem (iOS 15+, Android 10+) geeft de beste ervaring. Voor mobiel werkt het beste als je de app eerst installeert via &quot;Toevoegen aan startscherm&quot;.
          </div>
        </details>

        <details className="landing__faq-item">
          <summary className="landing__faq-q">Ik kan niet verbinden — wat nu?</summary>
          <div className="landing__faq-a">
            Sommige netwerken (schoolwifi, bedrijfsnetwerken) blokkeren BitTorrent-trackers. Probeer <code>avalon.k1dev.nl/play?signal=nostr</code> als alternatief signaal. Alle spelers in dezelfde kamer moeten dezelfde optie gebruiken.
          </div>
        </details>
      </section>

      <footer className="landing__footer">
        v{__APP_VERSION__} · {__APP_COMMIT__} · gemaakt door k1dev
      </footer>
    </div>
  );
}
