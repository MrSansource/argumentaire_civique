import { useEffect, useRef, useState, type ReactNode } from "react";
import { canLink, kinds, relations, safeUrl, type Edge, type Item, type Kind, type MapDoc } from "./model";
import { Icon } from "./icons";

export function Modal({ title, children, close }: {title: string; children: ReactNode; close: ()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog = ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} className="at-dialog" aria-labelledby="modal-heading" onCancel={close}
    onClick={e=>{ if(e.target === e.currentTarget) close(); }}>
    <div><div className="at-dialog-head"><h2 id="modal-heading">{title}</h2><button aria-label="Fermer" onClick={close}><Icon name="close"/></button></div>
      {children}</div>
  </dialog>;
}

export function EditItem({ initial, save, close, used }: {
  initial?: Item; save: (item: Item)=>void; close: ()=>void; used: number;
}) {
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "Idée");
  const [error,setError] = useState("");
  return <Modal title={initial?"Modifier l’élément":"Nouvel élément"} close={close}>
    <form onSubmit={e=>{
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const get = (s: string) => String(f.get(s) || "").trim();
      const url = get("url");
      if (!get("title")) return setError("Saisissez un titre.");
      if (url && !safeUrl(url)) return setError("Utilisez une adresse web commençant par https:// ou http://.");
      const tags = Array.from(new Set(get("tags").split(",").map(t=>t.trim().toLowerCase()).filter(Boolean)));
      save({id:initial?.id ?? crypto.randomUUID(), kind, title:get("title"), text:get("text"), tags,
        source:get("source"), url, art:initial?.art && kind==="Scène"});
    }}>
      <label>Type<select value={kind} onChange={e=>setKind(e.target.value as Kind)}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Titre<input required maxLength={105} name="title" defaultValue={initial?.title} placeholder="Une question, un constat, une idée…"/></label>
      <label>Texte<textarea name="text" rows={3} defaultValue={initial?.text}/></label>
      <label>Sujets séparés par des virgules<input name="tags" defaultValue={initial?.tags.join(", ")} placeholder="entraide, voisinage"/></label>
      <label>Origine ou référence<input name="source" defaultValue={initial?.source} placeholder="Auteur, ouvrage, date ou scène fictive"/></label>
      <label>Lien vers la source<input name="url" type="url" defaultValue={initial?.url} placeholder="https://…"/></label>
      {used>1 && <p>L’élément est commun à {used} cartes. Elles seront toutes mises à jour.</p>}
      {error && <p role="alert">{error}</p>}
      <div className="at-actions"><button type="button" className="at-outline" onClick={close}>Annuler</button><button className="at-primary">{initial?"Enregistrer":"Créer et placer"}</button></div>
    </form>
  </Modal>;
}

export function EditLink({edge, n, doc, items, close, save, remove}: {
  edge: Edge; n: number; doc: MapDoc; items: Map<string,Item>; close: ()=>void;
  save:(edge:Edge)=>void; remove:()=>void;
}) {
  const [draft,setDraft] = useState(edge);
  const valid = canLink(doc, draft, n);
  const select = (key: "from"|"to") => <label>{key==="from"?"Départ":"Arrivée"}
    <select value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})}>
      {doc.pins.map(p=><option key={p.id} value={p.id}>{items.get(p.id)!.title}</option>)}
    </select>
  </label>;
  return <Modal title={n===-1?"Relier deux éléments":"Modifier le lien"} close={close}>
    <form onSubmit={e=>{e.preventDefault(); if(valid) save(draft);}}>
      {select("from")}
      <div className="at-pair"><label>Relation<select value={draft.verb} onChange={e=>setDraft({...draft,verb:e.target.value})}>
        {Object.entries(relations).map(([group,options])=><optgroup label={group} key={group}>{options.map(v=><option key={v}>{v}</option>)}</optgroup>)}
      </select></label><button type="button" className="at-outline" title="Inverser le sens" aria-label="Inverser le sens" onClick={()=>setDraft({...draft,from:draft.to,to:draft.from})}><Icon name="swap"/></button></div>
      {select("to")}
      <label>Pourquoi ce lien ?<textarea rows={4} value={draft.note} onChange={e=>setDraft({...draft,note:e.target.value})} placeholder="Précisez le raisonnement ou ses limites…"/></label>
      {!valid && <p role="alert">{draft.from===draft.to?"Choisissez deux éléments différents.":"Cette relation existe déjà dans ce sens."}</p>}
      <div className="at-actions">
        {n!==-1 && <button className="at-danger" type="button" onClick={remove}>Supprimer le lien</button>}
        <button className="at-primary" disabled={!valid}>{n===-1?"Créer le lien":"Enregistrer"}</button>
      </div>
    </form>
  </Modal>;
}
