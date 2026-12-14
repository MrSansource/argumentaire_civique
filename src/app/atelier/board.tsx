import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Icon, KindLabel } from "./icons";
import { height, WIDTH, type Pin, type MapDoc, type Item, type Point } from "./model";

type View = Point & { scale: number };
type Box = Pin & { h: number };
const clamp = (n: number) => Math.min(1.7, Math.max(0.12, n));

function route(a: Box, b: Box, offset: number) {
  const x = a.x + WIDTH / 2, y = a.y + a.h / 2;
  const u = b.x + WIDTH / 2, v = b.y + b.h / 2;
  const dx = u - x, dy = v - y;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  let p: number[], q: number[], r: number[], s: number[];
  if (Math.abs(dx) >= WIDTH + 35 && Math.abs(dy) > 256) {
    p = [x + sx * 85 + offset, y + sy * (a.h / 2 + 1)];
    s = [u - sx * 82 + offset, v - sy * (b.h / 2 + 4)];
    q = [p[0], p[1] + sy * 80];
    r = [s[0], s[1] - sy * 68];
  } else if (Math.abs(dx) / WIDTH > Math.abs(dy) / ((a.h + b.h) / 2)) {
    p = [x + sx * (WIDTH / 2 + 1), y + offset];
    s = [u - sx * (WIDTH / 2 + 4), v + offset];
    const bend = Math.max(34, Math.abs(p[0] - s[0]) * .55);
    q = [p[0] + sx * bend, p[1]];
    r = [s[0] - sx * bend, s[1]];
  } else {
    p = [x + offset, y + sy * (a.h / 2 + 1)];
    s = [u + offset, v - sy * (b.h / 2 + 4)];
    const bend = Math.max(34, Math.abs(p[1] - s[1]) * .55);
    q = [p[0], p[1] + sy * bend];
    r = [s[0], s[1] - sy * bend];
  }
  const mid = (i: number) => (p[i] + 3*q[i] + 3*r[i] + s[i]) / 8;
  return { path: "M" + p + " C" + q + " " + r + " " + s, left: mid(0), top: mid(1), start: p };
}

export function Board({doc, items, linking, highlight, open, onEdge, move, drop, onTag, cancel, onLibrary}: {
  doc: MapDoc; items: Map<string, Item>; linking: string | null; highlight: string;
  open: (id: string) => void; onEdge: (i: number) => void;
  move: (p: Pin) => void; drop: (id: string, p: Point) => void;
  onTag: (tag: string) => void; cancel: () => void; onLibrary: () => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const [dimensions, resize] = useState({w: 1000, h: 650});
  const [manual, setManual] = useState<View | null>(null);
  const [drag, setDrag] = useState<Pin | null>(null);
  const start = useRef<{ id: number; pos: Point; pin?: Pin; view: View; moved: boolean } | null>(null);
  const dragged = useRef(false);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      resize({ w: entry.contentRect.width, h: entry.contentRect.height });
      setManual(null);
    });
    observer.observe(area.current!);
    return () => observer.disconnect();
  }, []);
  const portrait = dimensions.w < 630 && dimensions.h > dimensions.w;
  const pins = portrait ? doc.pins.map(({id,x,y})=>({id,x:y*1.03,y:x*1.09})) : doc.pins;
  function toDocument(p: Point) {
    return portrait ? {x:p.y/1.09, y:p.x/1.03} : {x:p.x,y:p.y};
  }
  const boxes = pins.map(p => ({ ...(drag?.id === p.id ? drag : p), h: height(items.get(p.id)!) }));
  const byId = new Map(boxes.map(p => [p.id, p]));
  const minX = Math.min(...pins.map(p => p.x)), minY = Math.min(...pins.map(p => p.y));
  const sizeX = Math.max(...pins.map(p => p.x + WIDTH)) - minX;
  const sizeY = Math.max(...pins.map(p => p.y + height(items.get(p.id)!))) - minY;
  const {w,h} = dimensions;
  const autoScale = Math.min(1.17, (w - (w < 600 ? 26 : 78))/sizeX, (h - 44)/sizeY);
  const view = manual ?? (boxes.length ? { scale: autoScale, x: (w-sizeX*autoScale)/2-minX*autoScale, y: (h-sizeY*autoScale)/2-minY*autoScale } : {scale: 1, x: 0, y: 0});
  function zoom(factor: number, x = w/2, y = h/2) {
    const scale = clamp(view.scale*factor);
    setManual({scale, x: x-(x-view.x)*scale/view.scale, y: y-(y-view.y)*scale/view.scale});
  }
  function pointerDown(e: PointerEvent, pin?: Pin) {
    if (!e.isPrimary || e.button !== 0 || (pin && linking !== null)) return;
    if ((e.target as Element).closest("button:not(.at-open)")) return;
    dragged.current = false;
    start.current = {id:e.pointerId, pos:{x:e.clientX, y:e.clientY}, pin, view, moved:false};
  }
  function pointerMove(e: PointerEvent) {
    const op = start.current;
    if (!op || op.id !== e.pointerId) return;
    const dx = e.clientX-op.pos.x, dy = e.clientY-op.pos.y;
    if (!op.moved && Math.hypot(dx,dy) < 5) return;
    if (!op.moved) area.current?.setPointerCapture(e.pointerId);
    dragged.current = op.moved = true;
    if (op.pin) setDrag({ id: op.pin.id, x: op.pin.x+dx/op.view.scale, y: op.pin.y+dy/op.view.scale });
    else setManual({...op.view, x:op.view.x+dx, y:op.view.y+dy});
  }
  function pointerEnd(e: PointerEvent) {
    const op = start.current;
    if (!op || op.id !== e.pointerId) return;
    if (op.moved && op.pin && e.type !== "pointercancel") {
      setManual(op.view);
      move({id:op.pin.id, ...toDocument({x:op.pin.x+(e.clientX-op.pos.x)/op.view.scale, y:op.pin.y+(e.clientY-op.pos.y)/op.view.scale})});
    }
    start.current = null;
    setDrag(null);
  }
  return <div className={"at-canvas"+(portrait && view.scale < .82?" at-compact":"")}>
    <div className="at-field" ref={area} onPointerDown={e => pointerDown(e)} onPointerMove={pointerMove}
      onPointerUp={pointerEnd} onPointerCancel={pointerEnd}
      onWheel={e => {
        if (e.ctrlKey || e.metaKey) return;
        const rect = area.current!.getBoundingClientRect();
        zoom(Math.exp(-Math.sign(e.deltaY)*.11), e.clientX-rect.left, e.clientY-rect.top);
      }}
      onDragOver={e => { if (e.dataTransfer.types.includes("application/x-carte")) e.preventDefault(); }}
      onDrop={e => {
        e.preventDefault();
        const id=e.dataTransfer.getData("application/x-carte");
        if (!items.has(id)) return;
        const rect = area.current!.getBoundingClientRect();
        drop(id, toDocument({x:(e.clientX-rect.left-view.x)/view.scale-WIDTH/2, y:(e.clientY-rect.top-view.y)/view.scale-85}));
      }}>
      {!boxes.length && <div className="at-empty"><Icon name="network" size={32}/><h2>Par où commencer ?</h2><p>Choisissez une scène, une question ou une idée dans la bibliothèque.</p><button className="at-primary" onClick={onLibrary}>Ouvrir la bibliothèque</button></div>}
      <div className="at-plane" style={{ transform: "translate("+view.x+"px,"+view.y+"px) scale("+view.scale+")" }}>
        <svg className="at-lines" width="1" height="1" aria-hidden="true">
          <defs><marker id="at-arrow" orient="auto" markerWidth="8" markerHeight="8" refX="6.8" refY="4"><path d="M1 1L7 4 1 7" fill="none" stroke="#71847d" strokeWidth="1.25"/></marker></defs>
          {doc.edges.map((edge,i) => {
            const a = byId.get(edge.from)!, b = byId.get(edge.to)!;
            const between = doc.edges.filter(e => (e.from === edge.from && e.to === edge.to) || (e.from === edge.to && e.to === edge.from));
            const offset = (between.indexOf(edge) - (between.length - 1)/2) * Math.min(36, 132/between.length);
            const {path, left, top, start} = route(a,b,offset);
            const width = 18 + edge.verb.length * (portrait ? 9 : 6.7);
            return <g key={i}>
              <path d={path} fill="none" stroke="#82968b" strokeWidth="1.65" markerEnd="url(#at-arrow)"/>
              <circle cx={start[0]} cy={start[1]} r="3" fill="#81978c"/>
              <foreignObject x={left-width/2} y={top-14} width={width} height="28">
                <button className="at-edge" aria-label={items.get(edge.from)?.title+" "+edge.verb+" "+items.get(edge.to)?.title}
                  title={edge.note || "Modifier la relation"} onClick={() => onEdge(i)}>{edge.verb}</button>
              </foreignObject>
            </g>;
          })}
        </svg>
        {boxes.map(p => {
          const item = items.get(p.id)!;
          const selected = linking === p.id;
          return <div key={p.id} data-id={p.id} data-kind={item.kind}
            className={"at-pin"+(selected || (highlight && item.tags.includes(highlight))?" at-highlight":"")+(linking!==null && !selected?" at-target":"")+(drag?.id===p.id?" at-drag":"")}
            style={{left:p.x, top:p.y, width:WIDTH, height:p.h}}
            onPointerDown={e => { e.stopPropagation(); pointerDown(e,p); }}>
            <button type="button" className="at-open" aria-label={item.title}
              onClick={e => { if (!dragged.current || e.detail === 0 || linking !== null) open(p.id); }}
              onKeyDown={e => {
                if (!e.key.startsWith("Arrow")) return;
                e.preventDefault();
                setManual(view);
                move({id:p.id, ...toDocument({x:p.x+(e.key==="ArrowLeft"?-12:e.key==="ArrowRight"?12:0), y:p.y+(e.key==="ArrowUp"?-12:e.key==="ArrowDown"?12:0)})});
              }}>
              <span className="at-pin-head"><KindLabel kind={item.kind}/>{item.source && <small>{item.source.startsWith("Scène fictive")?"Fiction":item.source.split(" · ")[0]}</small>}<Icon name="dots" size={19}/></span>
              {item.art && <span className="at-picture" aria-hidden="true"/>}
              <strong>{item.title}</strong>
              {item.kind!=="Question" && <span className="at-summary">{item.text}</span>}
            </button>
            <div className="at-tags">{item.tags.slice(0,2).map(tag =>
              <button key={tag} onClick={() => onTag(tag)} aria-pressed={tag===highlight}>{tag}</button>)}</div>
          </div>;
        })}
      </div>
    </div>
    <div className="at-canvas-bar">
      <div className="at-zoom">
        <button title="Dézoomer" aria-label="Dézoomer" onClick={()=>zoom(1/1.2)}><Icon name="minus"/></button>
        <button title="Taille réelle" onClick={()=>zoom(1/view.scale)}>{Math.round(view.scale*100)} %</button>
        <button title="Zoomer" aria-label="Zoomer" onClick={()=>zoom(1.2)}><Icon name="plus"/></button>
        <button title="Cadrer toute la carte" aria-label="Cadrer toute la carte" onClick={()=>setManual(null)}><Icon name="zoom"/></button>
      </div>
      {linking !== null ? <button className="at-cancel" onClick={cancel}>Annuler le lien <Icon name="close"/></button> :
        <span className="at-tip"><Icon name="hand" size={15}/> Glissez pour déplacer · Cliquez pour ouvrir</span>}
    </div>
  </div>;
}
