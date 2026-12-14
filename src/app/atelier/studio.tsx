"use client";

import { useEffect, useRef, useState } from "react";
import { initial, example, parseLibrary, place, unpin, kinds, matches, type Edge, type Item, type Library, type MapDoc, type Point } from "./model";
import { Board } from "./board";
import { Reading, Source, asText } from "./reading";
import { EditItem, EditLink, Modal } from "./dialogs";
import { Icon, KindLabel } from "./icons";

type Panel =
  | {type:"detail"; id:string}
  | {type:"edit"; id?:string}
  | {type:"edge"; n:number; edge:Edge}
  | {type:"maps" | "export" | "new" | "rename" | "delete"}
  | {type:"import"; library:Library};
const storage = "ac-atelier-v1";
const fresh = (title: string): MapDoc => ({ id: crypto.randomUUID(), title, pins:[], edges:[] });

function download(content: string, filename: string, mime: string) {
  const blob = URL.createObjectURL(new Blob([content], {type:mime+";charset=utf-8"}));
  const link = document.createElement("a");
  link.href = blob;
  link.download = filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(blob), 2000);
}

export function Studio() {
  const [history, setHistory] = useState<{ past: Library[]; now: Library; future: Library[] }>({past:[],now:initial,future:[]});
  const [saved, setSaved] = useState<"local"|"error"|"invalid"|"init">("init");
  const [panel, setPanel] = useState<Panel|null>(null);
  const [query, search] = useState("");
  const [kind, filter] = useState("");
  const [topic, tag] = useState("");
  const [reading, read] = useState(false);
  const [shelf, showShelf] = useState<boolean|null>(null);
  const [linking, link] = useState<string|null>(null);
  const [fileError,fileStatus] = useState("");
  const importFile = useRef<HTMLInputElement>(null);
  const {past, now, future} = history;
  const doc = now.maps.find(m=>m.id===now.active)!;
  const items = new Map(now.items.map(i=>[i.id,i]));
  const placed = new Set(doc.pins.map(p=>p.id));
  const results = now.items.filter(i=>matches(i,query,kind,topic));
  const topics = Array.from(new Set(now.items.flatMap(i=>i.tags))).sort((a,b)=>a.localeCompare(b,"fr"));
  const detail = panel?.type==="detail" ? items.get(panel.id) : undefined;
  const close = ()=>setPanel(null);

  useEffect(()=>{
    // Restaurer après hydratation sans jamais écrire l'exemple avant la lecture.
    let live = true;
    queueMicrotask(()=>{
      if (!live) return;
      let raw: string | null;
      try { raw = localStorage.getItem(storage); }
      catch { setSaved("error"); return; }
      try {
        if (raw) setHistory({past:[],now:parseLibrary(raw),future:[]});
        setSaved("local");
      } catch { setSaved("invalid"); }
    });
    return ()=>{live=false;};
  },[]);
  useEffect(()=>{
    function escape(e:KeyboardEvent) {
      if(e.key==="Escape" && !panel) {
        link(null);
        if (window.matchMedia("(max-width: 1000px)").matches) showShelf(false);
      }
    }
    window.addEventListener("keydown",escape);
    return ()=>window.removeEventListener("keydown",escape);
  },[panel]);

  function update(next: typeof history) {
    setHistory(next);
    close();
    link(null);
    if (topic && !next.now.items.some(i=>i.tags.includes(topic))) tag("");
    if (saved==="invalid") return;
    try { localStorage.setItem(storage, JSON.stringify(next.now)); setSaved("local"); }
    catch { setSaved("error"); }
  }
  function change(next: Library) {
    update({past:[...past.slice(-39),now], now:next, future:[]});
  }
  function changeDoc(next: MapDoc, library = now.items) {
    change({...now, items:library, maps:now.maps.map(m=>m.id===doc.id?next:m)});
  }
  function addMap(next: MapDoc) {
    change({...now,maps:[...now.maps,next],active:next.id});
    read(false);
    clear();
  }
  function clear() { search(""); filter(""); tag(""); }
  function hideMobile() { if (window.matchMedia("(max-width: 1000px)").matches) showShelf(false); }
  function chooseTopic(t: string) { tag(t===topic?"":t); search(""); filter(""); showShelf(true); close(); }
  function add(id:string, at?:Point, library=now.items) {
    if (placed.has(id)) {setPanel({type:"detail",id});return;}
    const pos = place(doc.pins, at ?? {x:347,y:77});
    changeDoc({...doc,pins:[...doc.pins,{...pos,id}]},library);
    hideMobile();
    read(false);
  }
  function saveItem(item:Item) {
    if (items.has(item.id)) change({...now, items:now.items.map(i=>i.id===item.id?item:i)});
    else {
      clear();
      add(item.id,undefined,[item,...now.items]);
    }
  }
  function open(id:string) {
    if (linking===null) {setPanel({type:"detail",id});return;}
    if (linking===id) { link(null); return; }
    if (!linking) {link(id);return;}
    setPanel({type:"edge",n:-1,edge:{from:linking,to:id,verb:"soutient",note:""}});
    link(null);
  }
  function onEdge(n:number) {
    link(null);
    setPanel({type:"edge",n,edge:doc.edges[n]});
  }
  function beginLink(from="") { close(); hideMobile(); read(false); link(from); }
  function toggleShelf() {
    showShelf(!(shelf ?? window.matchMedia("(min-width:1001px)").matches));
  }

  return <main className={"at-root "+(shelf===null?"":shelf?"at-show":"at-hide")}>
    <header className="at-header">
      <div className="at-brand"><span className="at-mark"><Icon name="network" size={21}/></span>
        <h1>Atelier de composition</h1></div>
      <span className={"at-saved"+(saved==="error" || saved==="invalid"?" at-warning":"")} role="status">
        <Icon name="save" size={17}/>{saved==="error"?"Sauvegarde indisponible":saved==="invalid"?"Copie illisible · exportez vos changements":saved==="init"?"Chargement…":"Enregistré sur cet appareil"}
      </span>
      <div className="at-switch" aria-label="Affichage">
        <button aria-pressed={!reading} onClick={()=>read(false)}><Icon name="network"/>Carte</button>
        <button aria-pressed={reading} onClick={()=>{link(null);read(true);}}><Icon name="read"/>Lecture</button>
      </div>
      <button className="at-primary at-export" aria-label="Exporter ou importer" onClick={()=>{fileStatus("");setPanel({type:"export"});}}><Icon name="export"/><span>Exporter</span></button>
    </header>
    <div className="at-main">
      {shelf && <button className="at-scrim" aria-label="Fermer la bibliothèque" onClick={()=>showShelf(false)}/>}
      <aside className="at-library" aria-label="Bibliothèque">
        <div className="at-filters">
          <div className="at-shelf-head"><Icon name="library" size={20}/><h2>Bibliothèque</h2>
            <button title="Masquer la bibliothèque" aria-label="Masquer la bibliothèque" onClick={()=>showShelf(false)}><Icon name="panel" size={18}/></button>
          </div>
          <div className="at-search"><Icon name="search"/><input type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Rechercher dans la bibliothèque" placeholder="Rechercher un élément…"/></div>
          <div className="at-facets">
            <label><select aria-label="Filtrer par type" value={kind} onChange={e=>filter(e.target.value)}><option value="">Tous les types</option>{kinds.map(k=><option key={k}>{k}</option>)}</select><Icon name="down" size={13}/></label>
            <label><select aria-label="Filtrer par sujet" value={topic} onChange={e=>tag(e.target.value)}><option value="">Tous les sujets</option>{topics.map(t=><option key={t}>{t}</option>)}</select><Icon name="down" size={13}/></label>
          </div>
          <div className="at-results"><span aria-live="polite">{results.length} élément{results.length===1?"":"s"}</span>
            {(query||topic||kind) && <button onClick={clear}>Tout afficher</button>}</div>
        </div>
        <div className="at-list">
          {results.map(item=><div key={item.id} className="at-entry" draggable={!placed.has(item.id)}
            onDragStart={e=>{ e.dataTransfer.setData("application/x-carte",item.id); e.dataTransfer.effectAllowed="copy"; }}>
            <button className="at-preview" onClick={()=>setPanel({type:"detail",id:item.id})}>
              <KindLabel kind={item.kind}/><strong>{item.title}</strong>
              <span>{item.tags.join("  ·  ")||item.source}</span>
            </button>
            {placed.has(item.id)
              ? <button className="at-in" aria-label={"Sur la carte · "+item.title} title="Déjà sur la carte · Voir" onClick={()=>setPanel({type:"detail",id:item.id})}><Icon name="check" size={15}/></button>
              : <button className="at-add" aria-label={"Ajouter · "+item.title} title="Ajouter à la carte" onClick={()=>add(item.id)}><Icon name="plus" size={17}/></button>}
          </div>)}
          {!results.length && <div className="at-no-results">Aucun élément trouvé.<button onClick={clear}>Effacer les filtres</button></div>}
        </div>
        <div className="at-new"><button className="at-outline" onClick={()=>setPanel({type:"edit"})}><Icon name="plus"/>Nouvel élément</button></div>
      </aside>
      <section className="at-center" aria-label="Espace de composition">
        <div className="at-toolbar">
          <button aria-label="Afficher la bibliothèque" className="at-reveal at-outline" onClick={toggleShelf}><Icon name="library"/><span>Bibliothèque</span></button>
          <div className="at-title">
            <button onClick={()=>setPanel({type:"maps"})} title="Gérer mes cartes"><h2>{doc.title}</h2><Icon name="down" size={17}/></button>
            <p>{doc.pins.length} élément{doc.pins.length===1?"":"s"} <span>·</span> {doc.edges.length} lien{doc.edges.length===1?"":"s"}</p>
          </div>
          <div className="at-history">
            <button title="Annuler" aria-label="Annuler" disabled={!past.length} onClick={()=>update({past:past.slice(0,-1),now:past.at(-1)!,future:[now,...future]})}><Icon name="undo"/></button>
            <button title="Rétablir" aria-label="Rétablir" disabled={!future.length} onClick={()=>update({past:[...past,now],now:future[0],future:future.slice(1)})}><Icon name="redo"/></button>
          </div>
          <button className="at-outline at-connect" aria-pressed={linking!==null} disabled={doc.pins.length<2}
            onClick={()=>linking===null?beginLink():link(null)}><Icon name="link"/>Relier</button>
        </div>
        {linking!==null && <p className="at-instruction" role="status">{linking?"Cliquez sur l’élément d’arrivée":"Cliquez sur l’élément de départ"}</p>}
        {reading ? <Reading key={doc.id} doc={doc} items={items} onOpen={open} onEdge={onEdge}/> :
          <Board key={doc.id+"-"+doc.pins.length} doc={doc} items={items} linking={linking} highlight={topic} open={open} onEdge={onEdge}
            move={p=>changeDoc({...doc,pins:doc.pins.map(pin=>pin.id===p.id?p:pin)})}
            drop={add} onTag={chooseTopic} cancel={()=>link(null)} onLibrary={()=>showShelf(true)}/>}
      </section>
    </div>
    {detail && <Modal title={detail.title} close={close}>
      <div className="at-detail">
        <KindLabel kind={detail.kind}/>
        {detail.art && <div className="at-picture"/>}
        <p>{detail.text}</p>
        <Source item={detail}/>
        <div className="at-tags">{detail.tags.map(t=><button key={t} onClick={()=>chooseTopic(t)}>{t}</button>)}</div>
        {placed.has(detail.id) && doc.edges.map((edge,n)=>{
          if (edge.from!==detail.id && edge.to!==detail.id) return null;
          return <button key={n} className="at-detail-link" onClick={()=>onEdge(n)}>{items.get(edge.from)!.title} <em>{edge.verb}</em> {items.get(edge.to)!.title}<Icon name="pen" size={13}/></button>;
        })}
        <div className="at-actions">
          <button className="at-outline" onClick={()=>setPanel({type:"edit",id:detail.id})}><Icon name="pen" size={15}/> Modifier</button>
          {placed.has(detail.id) ?
            <button disabled={doc.pins.length<2} className="at-primary" onClick={()=>beginLink(detail.id)}><Icon name="link"/>Relier à…</button>
            : <button className="at-primary" onClick={()=>add(detail.id)}><Icon name="plus"/>Ajouter à la carte</button>}
        </div>
        {placed.has(detail.id) && <button className="at-danger" onClick={()=>changeDoc(unpin(doc, detail.id))}><Icon name="minus"/> Retirer de la carte et détacher ses liens</button>}
        {!now.maps.some(m=>m.pins.some(p=>p.id===detail.id)) && !initial.items.some(i=>i.id===detail.id) &&
          <button className="at-danger" onClick={()=>change({...now,items:now.items.filter(i=>i.id!==detail.id)})}>Supprimer de la bibliothèque</button>}
      </div>
    </Modal>}
    {panel?.type==="edit" && <EditItem initial={items.get(panel.id || "")} save={saveItem} close={close}
      used={now.maps.filter(m=>m.pins.some(p=>p.id===panel.id)).length}/>}
    {panel?.type==="edge" && <EditLink {...panel} doc={doc} items={items} close={close}
      remove={()=>changeDoc({...doc,edges:doc.edges.filter((_,i)=>i!==panel.n)})}
      save={edge=>changeDoc({...doc,edges:panel.n===-1?[...doc.edges,edge]:doc.edges.map((e,i)=>i===panel.n?edge:e)})}/>}
    {panel?.type==="maps" && <Modal title="Mes cartes" close={close}>
      <div className="at-options">
        {now.maps.map(m=><button key={m.id} onClick={()=>{ if(m.id!==doc.id) { change({...now,active:m.id}); clear(); } else close(); }}>
          <Icon name={m.id===doc.id?"check":"network"}/><span>{m.title}<small>{m.pins.length} élément{m.pins.length!==1?"s":""}</small></span></button>)}
      </div>
      <div className="at-options">
        <button onClick={()=>setPanel({type:"new"})}><Icon name="plus"/> Nouvelle carte vide</button>
        <button onClick={()=>setPanel({type:"rename"})}><Icon name="pen"/> Renommer cette carte</button>
        <button onClick={()=>addMap({...doc,id:crypto.randomUUID(),title:doc.title+" (copie)"})}><Icon name="copy"/> Dupliquer cette carte</button>
        {example.pins.every(p=>items.has(p.id)) && <button onClick={()=>addMap({...example,id:crypto.randomUUID(),title:"Exemple · Voisinage"})}><Icon name="network"/> Reprendre la disposition de l’exemple</button>}
        {now.maps.length>1 && <button className="at-danger" onClick={()=>setPanel({type:"delete"})}><Icon name="trash"/> Supprimer cette carte</button>}
      </div>
    </Modal>}
    {(panel?.type==="new"|| panel?.type==="rename") && <Modal title={panel.type==="new"?"Nouvelle carte":"Renommer la carte"} close={close}>
      <form onSubmit={e=>{ e.preventDefault(); const title = String(new FormData(e.currentTarget).get("title")).trim();
        if(title) {if(panel.type==="new") addMap(fresh(title)); else changeDoc({...doc,title});}
      }}><label>Nom de la carte<input name="title" required pattern=".*\S.*" maxLength={100} defaultValue={panel.type==="new"?"":doc.title}/></label>
        <div className="at-actions"><button className="at-primary">{panel.type==="new"?"Créer la carte":"Enregistrer"}</button></div>
      </form>
    </Modal>}
    {panel?.type==="delete" && <Modal title="Supprimer cette carte ?" close={close}>
      <p>Les éléments de « {doc.title} » resteront dans la bibliothèque. Seuls la disposition et les liens seront retirés.</p>
      <div className="at-actions"><button className="at-outline" onClick={close}>Annuler</button><button className="at-primary" onClick={()=>{
        const remaining = now.maps.filter(m=>m.id!==doc.id);
        change({...now,maps:remaining,active:remaining[0].id});
      }}>Supprimer</button></div>
    </Modal>}
    {panel?.type==="export" && <Modal title="Exporter ou importer" close={close}>
      <p>Les cartes restent dans ce navigateur. Pour les retrouver ailleurs, enregistrez une copie complète.</p>
      <div className="at-options">
        <button onClick={()=>{download(asText(doc,items),"composition.md","text/markdown"); close();}}><Icon name="read"/><span>Exporter cette carte en texte<small>Markdown · éléments, liens et sources</small></span></button>
        <button onClick={()=>{download(JSON.stringify(now,null,2),"atelier.json","application/json");close();}}><Icon name="export"/><span>Enregistrer une copie complète<small>JSON · toutes les cartes et la bibliothèque</small></span></button>
        <button onClick={()=>importFile.current?.click()}><Icon name="import"/>Importer une copie complète</button>
        <input ref={importFile} hidden type="file" accept=".json,application/json" onChange={async e=>{
          const file = e.target.files?.[0];
          if (!file) return;
          e.target.value="";
          try { setPanel({type:"import",library:parseLibrary(await file.text())}); }
          catch { fileStatus("Fichier illisible. Sélectionnez une copie JSON de l’atelier."); }
        }}/>
      </div>
      {fileError && <p role="alert">{fileError}</p>}
    </Modal>}
    {panel?.type==="import" && <Modal title="Charger cette copie ?" close={close}>
      <p>Cette copie contient {panel.library.maps.length} carte(s) et {panel.library.items.length} éléments. Elle remplacera votre bibliothèque et vos cartes locales.</p>
      <div className="at-actions"><button className="at-outline" onClick={close}>Annuler</button><button className="at-primary" onClick={()=>{
        change(panel.library); clear(); read(false);
        if (saved==="invalid") {
          try { localStorage.setItem(storage, JSON.stringify(panel.library)); setSaved("local"); }
          catch { setSaved("error"); }
        }
      }}>Remplacer et ouvrir</button></div>
    </Modal>}
  </main>;
}
