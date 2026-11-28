import Link from "next/link";

const sections = [
  { number: "01", title: "Population", description: "Observer les répartitions, explorer les nomenclatures et leurs croisements.", tags: "FRANCE · MÉTIERS · CATÉGORIES", href: "/population", state: "Laboratoire disponible" },
  { number: "02", title: "Personnalités", description: "Étudier les modèles de personnalité et les descriptions de leurs catégories.", tags: "MBTI · FONCTIONS · SOURCES", href: "/personnalites", state: "Notes de recherche" },
  { number: "03", title: "Arguments", description: "Retrouver les idées, leurs sources, leurs objections et leur état de vérification.", tags: "CORPUS · THÈMES · RELECTURE", href: "/explorer", state: "Corpus pilote" },
  { number: "04", title: "Croisements", description: "Mettre en regard données, concepts et arguments pour explorer une question.", tags: "CONTEXTE · DISCUSSION · HYPOTHÈSES", href: "/croisements", state: "Atelier à construire" },
];

export default function Home() {
  return (
    <main className="workspace-home">
      <div className="workspace-topline"><span>ESPACE DE TRAVAIL</span><span>ARGUMENTAIRE CIVIQUE / 2026</span></div>
      <section className="workspace-intro">
        <div>
          <p className="workspace-eyebrow"><span /> UN PROJET EN CONSTRUCTION</p>
          <h1>Comprendre.<br /><em>Relier.</em> Discuter.</h1>
          <p className="workspace-lede">Un espace pour explorer la population, les idées et les arguments — et construire, progressivement, des réponses aux questions qui nous occupent.</p>
          <Link className="workspace-primary" href="/recherches">Explorer les recherches <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="workspace-figure" aria-hidden="true"><div className="figure-orbit orbit-one" /><div className="figure-orbit orbit-two" /><div className="figure-orbit orbit-three" /><div className="figure-center">AC<span>01 — 04</span></div><span className="figure-label label-one">POPULATION</span><span className="figure-label label-two">PERSONNALITÉS</span><span className="figure-label label-three">ARGUMENTS</span></div>
      </section>
      <section className="workspace-sections" aria-labelledby="sections-title">
        <div className="workspace-section-head"><div><p className="workspace-eyebrow">QUATRE CHANTIERS, UN MÊME PROJET</p><h2 id="sections-title">Les espaces de travail<span>.</span></h2></div><p>Chaque partie avance à son rythme. Les contenus indiquent ce qui est disponible et ce qui reste à vérifier.</p></div>
        <div className="workspace-cards">{sections.map((section) => <Link href={section.href} key={section.number} className="workspace-card"><div className="card-top"><span>{section.number} / 04</span><span aria-hidden="true">↗</span></div><div><p className="card-tags">{section.tags}</p><h3>{section.title}</h3><p>{section.description}</p></div><div className="card-status"><span />{section.state}</div></Link>)}</div>
      </section>
      <section className="workspace-focus"><div><p className="workspace-eyebrow">QUESTION EN COURS</p><h2>Solidarité, démocratie<br /><em>et avenir politique.</em></h2></div><div><p>Comment comprendre les évolutions politiques en France sans confondre vote, opinions et comportements ? Une première recherche relie données, anthropologie et sources du corpus.</p><Link href="/recherches">Voir les premières pistes <span aria-hidden="true">→</span></Link></div></section>
      <div className="workspace-bottom"><span>ARGUMENTAIRE CIVIQUE</span><span>UN ESPACE POUR CHERCHER ENSEMBLE</span><a href="https://github.com/MrSansource/argumentaire_civique">GITHUB ↗</a></div>
    </main>
  );
}
