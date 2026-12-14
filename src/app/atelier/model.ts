export const kinds = ["Scène", "Question", "Valeur", "Donnée", "Conclusion", "Objection", "Source", "Idée"] as const;
export type Kind = typeof kinds[number];
export type Item = {
  id: string;
  kind: Kind;
  title: string;
  text: string;
  tags: string[];
  source?: string;
  url?: string;
  art?: boolean;
};
export type Point = { x: number; y: number };
export type Pin = Point & { id: string };
export type Edge = { from: string; to: string; verb: string; note: string };
export type MapDoc = { id: string; title: string; pins: Pin[]; edges: Edge[] };
export type Library = { items: Item[]; maps: MapDoc[]; active: string };
export const relations = {
  "Point de départ": ["provient de", "décrit", "illustre", "soulève", "évoque"],
  "Réflexion": ["éclaire", "compare à", "élargit", "reformule", "met en tension"],
  "Raisonnement": ["soutient", "explique", "répond à", "dépend de"],
  "Mise à l’épreuve": ["nuance", "conteste", "questionne", "contredit"],
};
export const verbs = Object.values(relations).flat();
export const WIDTH = 262;
export function height(item: Item) {
  return item.art ? 252 : item.kind === "Question" ? 178 : 184;
}

const ined = "https://www.ined.fr/fr/tout-savoir-population/parole/impacts-du-premier-confinement-aux-differents-ages-vie";
const result = "Ined · Enquête Coconel, printemps 2020";
const mqmv = "https://data.ined.fr/index.php/catalog/247";
const card = (id: string, kind: Kind, title: string, text: string, tags: string[], extra: Partial<Item> = {}): Item =>
  ({ id, kind, title: title.replaceAll(" ?", " ?"), text, tags, ...extra });

const items = [
  card("repas", "Scène", "Un repas sur le palier", "Chaque soir, une voisine apporte un plat à son voisin en convalescence.", ["entraide", "voisinage"], { art: true, source: "Scène fictive écrite pour l’atelier" }),
  card("retour", "Question", "Faut-il rendre la pareille pour s’entraider ?", "Est-ce le geste, l’intention ou la possibilité d’un retour qui compte ?", ["entraide", "réciprocité"]),
  card("solidarite", "Valeur", "La solidarité", "Aider quelqu’un parce qu’il en a besoin, même s’il ne peut rien offrir en retour.", ["entraide", "solidarité"]),
  card("aide", "Donnée", "60 % ont aussi aidé", "Pendant le confinement, 60 % des 75 ans et plus aidés par le voisinage ont aussi rendu service.", ["voisinage", "réciprocité"], { source: result, url: ined }),
  card("delai", "Objection", "Et si le retour venait plus tard ?", "Un service peut être rendu des mois après, voire à une autre personne.", ["réciprocité", "temps"]),
  card("constat", "Conclusion", "L’aide peut être à sens unique", "On peut recevoir un service sans en rendre un sur la même période.", ["entraide", "réciprocité"]),
  card("conf", "Source", "Les solidarités de voisinage", "L’Ined examine les services rendus et reçus selon l’âge pendant le premier confinement. Entretien publié le 7 avril 2021.", ["voisinage", "entraide"], { source: result, url: ined }),
  card("motif", "Question", "Qu’est-ce qui nous touche dans ce geste ?", "Est-ce la discrétion du geste, sa répétition ou le fait que rien n’ait été demandé ?", ["entraide", "solidarité"]),
  card("mesure", "Objection", "Un geste ne dit pas tout de son motif", "Compter les services rendus ne révèle pas si l’on attendait quelque chose en retour.", ["réciprocité", "motivation"]),
  card("service", "Donnée", "Quatre personnes sur dix", "Au printemps 2020, quatre Français sur dix déclarent avoir rendu un service dans leur quartier.", ["entraide", "voisinage"], { source: result, url: ined }),
  card("quartier", "Source", "Mon quartier, mes voisins", "En 2018, une enquête sur les relations entre voisins a recueilli 2 572 questionnaires dans 14 territoires des régions parisienne et lyonnaise.", ["voisinage", "confiance"], { source: "Ined · Notice de l’enquête de 2018", url: mqmv }),
  card("choix", "Valeur", "La liberté de refuser", "Pouvoir décliner une aide sans avoir à justifier son refus.", ["autonomie", "entraide"]),
  card("cles", "Scène", "Les clés du troisième", "Avant ses vacances, Malik confie ses clés à sa voisine pour qu’elle arrose les plantes.", ["voisinage", "confiance"], { source: "Scène fictive écrite pour l’atelier" }),
  card("quartiers", "Question", "Le quartier change-t-il les liens ?", "Quelles occasions de se rencontrer offre un immeuble, un lotissement ou un village ?", ["voisinage", "confiance"]),
  card("habitude", "Idée", "Se croiser rendrait le premier pas plus facile", "Hypothèse à vérifier en comparant plusieurs lieux et les occasions de rencontre qu’ils offrent.", ["voisinage", "confiance"]),
  card("comparaison", "Donnée", "Avant le confinement", "En temps ordinaire, 85 % des personnes de 75 ans et plus aidées par le voisinage rendaient elles-mêmes service, selon les chercheuses.", ["réciprocité", "temps"], { source: result, url: ined }),
];

export const example: MapDoc = {
  id: "voisins", title: "L’entraide entre voisins",
  pins: [
    { id: "repas", x: 0, y: 0 }, { id: "retour", x: 347, y: 77 },
    { id: "constat", x: 694, y: 20 }, { id: "solidarite", x: 0, y: 359 },
    { id: "delai", x: 347, y: 385 }, { id: "aide", x: 694, y: 379 },
  ],
  edges: [
    { from: "repas", to: "retour", verb: "soulève", note: "Le voisin n’a rien promis en échange. Le récit suffit à poser la question, sans établir ce qui se passe en général." },
    { from: "repas", to: "solidarite", verb: "illustre", note: "Une lecture possible de la scène. L’amitié ou l’habitude pourraient aussi expliquer ce geste." },
    { from: "constat", to: "retour", verb: "répond à", note: "La réponse porte sur la réciprocité pendant une période donnée. Le sens moral du devoir de rendre reste ouvert." },
    { from: "aide", to: "constat", verb: "soutient", note: "Si 60 % ont aussi rendu service, environ 40 % ne l’ont pas fait pendant la période étudiée. L’enquête ne dit pas si les services étaient rendus aux mêmes personnes." },
    { from: "delai", to: "constat", verb: "nuance", note: "Le calendrier de l’enquête laisse de côté les services échangés avant ou après le confinement." },
  ],
};
const order = ["repas", "motif", "solidarite", "conf", "aide", "mesure", "retour", "delai", "constat"];
export const initial: Library = {
  items: [...order.map(id=>items.find(i=>i.id===id)!), ...items.filter(i=>!order.includes(i.id))],
  maps: [example], active: example.id,
};

export function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("’", "'").trim();
}

export function matches(item: Item, query: string, kind: string, tag: string) {
  const full = normalize([item.title, item.text, item.source, item.kind, ...item.tags].join(" "));
  return (!kind || item.kind === kind) && (!tag || item.tags.includes(tag))
    && normalize(query).split(/\s+/).every(word => full.includes(word));
}

export function unpin(doc: MapDoc, id: string): MapDoc {
  return { ...doc, pins: doc.pins.filter(p => p.id !== id), edges: doc.edges.filter(e => e.from !== id && e.to !== id) };
}

// Chercher l'emplacement libre le plus proche du point visé.
export function place(pins: Pin[], near: Point): Point {
  const free = (pos: Point) => pins.every(p => Math.abs(pos.x-p.x) >= WIDTH+35 || Math.abs(pos.y-p.y) >= 283);
  if (free(near)) return near;
  for (let radius = 1; ; radius++) {
    const options: Point[] = [];
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        if (Math.max(Math.abs(x), Math.abs(y)) !== radius) continue;
        const candidate = { x: near.x + x * 347, y: near.y + y * 322 };
        if (free(candidate)) options.push(candidate);
      }
    }
    if (options.length) {
      const score = (p: Point) => Math.abs(p.x-near.x) + 1.4*Math.abs(p.y-near.y);
      return options.sort((a,b)=>score(a)-score(b))[0];
    }
  }
}

export function canLink(doc: MapDoc, edge: Edge, edit = -1) {
  return edge.from !== edge.to && verbs.includes(edge.verb)
    && [edge.from, edge.to].every(id => doc.pins.some(p => p.id === id))
    && !doc.edges.some((e, i) => i !== edit && e.from === edge.from && e.to === edge.to && e.verb === edge.verb);
}

export function safeUrl(url?: string) {
  if (!url) return false;
  try { return ["https:", "http:"].includes(new URL(url).protocol); }
  catch { return false; }
}

export function parseLibrary(raw: string): Library {
  const value: Library = JSON.parse(raw);
  const str = (v: unknown) => typeof v === "string";
  const validIds = (rows: {id:string}[]) => rows.every(e => str(e.id) && e.id.length > 0) && new Set(rows.map(e => e.id)).size === rows.length;
  if (!validIds(value.items) || !validIds(value.maps) || !value.maps.some(m => m.id === value.active)
      || !value.items.every(i => kinds.includes(i.kind) && str(i.title) && str(i.text) && i.tags.every(str)
        && (i.source === undefined || str(i.source)) && (!i.url || safeUrl(i.url)))
      || !value.maps.every(m => str(m.title) && validIds(m.pins)
        && m.pins.every(p => value.items.some(i => i.id === p.id) && Number.isFinite(p.x) && Number.isFinite(p.y))
        && m.edges.every((e, n) => str(e.note) && canLink(m, e, n)))) {
    throw new Error("Cette sauvegarde est illisible.");
  }
  return value;
}
