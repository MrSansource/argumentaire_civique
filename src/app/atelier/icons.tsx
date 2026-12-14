import type { Kind } from "./model";

const paths = {
  Scène: "M3 5h18v14H3z M7 5v14m10-14v14M3 9h4m-4 6h4m10-6h4m-4 6h4",
  Question: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9.3 9a2.8 2.8 0 1 1 4.2 2.5c-1.3.8-1.5 1-1.5 2.4m0 3v.1",
  Valeur: "M12 21S2 14.6 2 8.4C2 3 8 1.5 12 6c4-4.5 10-3 10 2.4C22 14.6 12 21 12 21Z",
  Donnée: "M3 3v18h18M8 16v-5m5 5V5m5 11V8",
  Conclusion: "M5 22V4m0 0c6-5 9 5 16 0v11c-8 5-10-5-16 0",
  Objection: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 8v3m0 3v.1",
  Source: "M4 3h10l5 5v13H4z M14 3v6h5M8 13h7m-7 4h5",
  Idée: "M9 21h6m-6-4c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8z",
  plus: "M12 5v14M5 12h14", minus: "M5 12h14", check: "m4 12 5 5L20 6",
  close: "M5 5l14 14m0-14L5 19", arrow: "M3 12h18m-6-6 6 6-6 6",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5",
  down: "m6 9 6 6 6-6", undo: "M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12h-2",
  redo: "M16 4l5 5-5 5m5-5H10a6 6 0 0 0 0 12h2",
  link: "M14 9a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2m-3-2a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2",
  zoom: "M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6",
  library: "M3 4h4v16H3zm5 0h4v16H8zm6 1 4-1 4 15-4 1z",
  network: "M2 3h6v5H2zm14 13h6v5h-6zM2 16h6v5H2zM5 8v8m0-5h11q3 0 3 3v2",
  read: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  out: "M14 3h7v7m0-7L10 14m0-9H4v15h15v-6",
  export: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  pen: "m4 16 13-13 4 4L8 20l-5 1zM14 6l4 4",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  dots: "M5 12a.8.8 0 1 0 0-.1m7 .1a.8.8 0 1 0 0-.1m7 .1a.8.8 0 1 0 0-.1",
  trash: "M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7",
  panel: "M2 4h20v16H2zM9 4v16m8-11-3 3 3 3",
  tag: "M3 3h9l9 9-9 9-9-9zM8 8h.1",
  swap: "M3 7h17l-4-4m5 14H4l4 4",
  grip: "M9 5h.2M9 12h.2M9 19h.2M15 5h.2M15 12h.2M15 19h.2",
  hand: "M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5L2 13q1-3 5 0Z",
  save: "M6 17a5 5 0 0 1-.2-10A7 7 0 0 1 19 9a4 4 0 0 1 0 8m-11-3 3 3 5-6",
  import: "M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5",
};
export type IconName = keyof typeof paths;
export function Icon({name, size = 17}: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={name === "grip" ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}

export function KindLabel({kind}: { kind: Kind }) {
  return <span className="at-kind" data-kind={kind}><Icon name={kind} size={16}/>{kind}</span>;
}
