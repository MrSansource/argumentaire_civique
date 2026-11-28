import Link from "next/link";
import { notFound } from "next/navigation";
import notes from "../../../../content/research-notes.json";

export function generateStaticParams() { return notes.map(note => ({slug: note.slug})); }

function inline(text: string) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return /^https?:\/\//i.test(link[2]) ? <a key={i} href={link[2]}>{link[1]} ↗</a> : <span key={i}>{link[1]}</span>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2,-2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1,-1)}</em>;
    return part;
  });
}

function NoteBody({ content }: {content: string}) {
  return <div className="note-body">{content.split(/\n\s*\n/).map((block, i) => {
    const text = block.trim();
    if (!text) return null;
    if (text.startsWith("# ")) return null;
    if (text.startsWith("## ")) return <h2 key={i}>{inline(text.slice(3))}</h2>;
    if (text.startsWith("### ")) return <h3 key={i}>{inline(text.slice(4))}</h3>;
    const lines = text.split("\n");
    if (lines.every(line => /^[-*] /.test(line))) return <ul key={i}>{lines.map((line,j) => <li key={j}>{inline(line.slice(2))}</li>)}</ul>;
    if (lines.every(line => /^\d+\. /.test(line))) return <ol key={i}>{lines.map((line,j) => <li key={j}>{inline(line.replace(/^\d+\. /,""))}</li>)}</ol>;
    return <p key={i}>{inline(lines.join(" "))}</p>;
  })}</div>;
}

export default async function NotePage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const note = notes.find(item => item.slug === slug);
  if (!note) notFound();
  return <main className="workspace-page note-page"><div className="workspace-topline"><span>DOCUMENT / NOTE DE TRAVAIL</span><span>RECHERCHE EN COURS</span></div><div className="note-header"><Link href={note.category === "mbti" ? "/personnalites" : "/recherches"}>← Retour aux documents</Link><p className="workspace-eyebrow">{note.category === "mbti" ? "PERSONNALITÉS" : note.category === "methode" ? "MÉTHODE" : "RECHERCHE"}</p><h1>{note.title}</h1><p>{note.subtitle}</p></div><div className="note-layout"><aside><strong>DOCUMENT DE TRAVAIL</strong><p>Contenu à relire et à compléter. Les liens web des sources sont accessibles dans le texte.</p></aside><NoteBody content={note.content} /></div></main>;
}
