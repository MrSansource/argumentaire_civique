import { Icon, KindLabel } from "./icons";
import { safeUrl, type Edge, type Item, type MapDoc } from "./model";

export function Source({item}: {item: Item}) {
  if (item.url && safeUrl(item.url)) return <a className="at-ref" target="_blank" rel="noopener noreferrer" href={item.url}>{item.source || new URL(item.url).hostname}<Icon name="out" size={14}/></a>;
  return item.source ? <p className="at-ref">{item.source}</p> : null;
}

function groups(doc: MapDoc) {
  const support = doc.edges.filter(edge => edge.verb === "soutient");
  return Array.from(new Set(support.map(e => e.to))).map(id => ({
    id, reasons: support.filter(e=>e.to===id),
    limits: doc.edges.filter(e=>e.to===id && ["nuance", "conteste", "questionne", "contredit"].includes(e.verb)),
  }));
}

export function asText(doc: MapDoc, index: Map<string,Item>) {
  const name = (id: string) => index.get(id)!.title;
  const list = ["# " + doc.title];
  for (const {id,reasons,limits} of groups(doc)) {
    list.push("## Argument · " + name(id));
    for (const edge of [...reasons, ...limits]) list.push("**"+name(edge.from)+"** "+edge.verb+" « "+name(id)+" »", edge.note);
  }
  list.push("## Éléments");
  for (const pin of doc.pins) {
    const item = index.get(pin.id)!;
    list.push("### "+ item.kind + " · "+item.title, item.text, item.source || "", item.url || "", item.tags.join(" · "));
  }
  list.push("## Liens");
  for (const e of doc.edges) list.push("« "+name(e.from)+" » "+e.verb+" « "+name(e.to)+" »", e.note);
  return list.filter(Boolean).join("\n\n");
}

export function Reading({doc, items, onOpen, onEdge}: {doc: MapDoc; items: Map<string, Item>; onOpen: (id: string)=>void; onEdge: (i: number)=>void}) {
  const args = groups(doc);
  const related = (e: Edge) => <li key={doc.edges.indexOf(e)}>
    <button className="at-row-link" onClick={()=>onEdge(doc.edges.indexOf(e))}>
      {items.get(e.from)!.title} <em>{e.verb}</em> {items.get(e.to)!.title} <Icon name="pen" size={14}/>
    </button>{e.note && <p>{e.note}</p>}
  </li>;
  return <section className="at-reading" aria-label="Lecture de la composition"><div>
    {!doc.pins.length && <p>Ajoutez des éléments depuis la bibliothèque pour commencer.</p>}
    {args.map(({id,reasons,limits}) => <article key={id}>
      <small>Argument proposé</small>
      <h2>{items.get(id)!.title}</h2><p>{items.get(id)!.text}</p>
      <h3>Raisons avancées</h3>
      <ul>{reasons.map(e=><li key={e.from}><button className="at-row-link" onClick={()=>onOpen(e.from)}>{items.get(e.from)!.title} <Icon name="out" size={14}/></button>
        <p>{items.get(e.from)!.text}</p><Source item={items.get(e.from)!}/>
        {e.note && <p className="at-explain">{e.note}</p>}</li>)}</ul>
      {limits.length>0 && <><h3>Objections et limites</h3><ul>{limits.map(related)}</ul></>}
    </article>)}
    {!args.length && doc.pins.length>0 && <p>La discussion reste ouverte. Reliez une raison à une conclusion avec « soutient » pour les lire ensemble.</p>}
    {doc.edges.length>0 && <><h3>Tous les liens</h3><ul>{doc.edges.map(related)}</ul></>}
    {doc.pins.length>0 && <h3>Éléments de la carte</h3>}
    {doc.pins.map(p => {
      const item=items.get(p.id)!;
      return <div key={item.id} className="at-reading-item"><KindLabel kind={item.kind}/>
        <button className="at-row-link" onClick={()=>onOpen(item.id)}>{item.title}<Icon name="out" size={14}/></button>
        <p>{item.text}</p><Source item={item}/></div>;
    })}
  </div></section>;
}
