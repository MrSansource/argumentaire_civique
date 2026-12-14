"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const groups = [
  { num: "01", label: "Population", icon: "◫", href: "/population", links: [{label: "Laboratoire France", href: "/population"}, {label: "Atlas métiers USA", href: "/metiers"}, {label: "Nomenclatures", href: "/population#dimensions-population"}] },
  { num: "02", label: "Personnalités", icon: "◉", href: "/personnalites", links: [{label: "MBTI & fonctions", href: "/personnalites"}, {label: "Notes de recherche", href: "/personnalites#notes"}] },
  { num: "03", label: "Arguments", icon: "≡", href: "/explorer", links: [{label: "Explorer le corpus", href: "/explorer"}, {label: "Atelier de composition", href: "/atelier"}, {label: "Relire", href: "/relecture"}, {label: "Contribuer", href: "/contribuer"}] },
  { num: "04", label: "Croisements", icon: "⌘", href: "/croisements", links: [{label: "Vue d’ensemble", href: "/croisements"}, {label: "Atelier de discussion", href: "/composer"}] },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const pathname = usePathname();
  const closeOnMobile = () => { if (window.matchMedia("(max-width: 760px)").matches) setExpanded(false); };
  const compact = pathname === "/atelier" && expanded === null;
  return <div className={`workspace-shell ${expanded === true ? "shell-expanded" : expanded === false || compact ? "shell-collapsed" : "shell-auto"}`}>
    <aside className="workspace-sidebar" aria-label="Navigation du projet">
      <div className="sidebar-brand"><Link href="/" onClick={closeOnMobile} className="sidebar-logo" aria-label="Accueil">ac<span>.</span></Link><div className="sidebar-brand-name">Argumentaire<br /><strong>civique</strong></div><button type="button" className="sidebar-toggle sidebar-close" aria-label="Replier le menu" onClick={() => setExpanded(false)}>‹</button></div>
      <div className="sidebar-caption">NAVIGATION <span>04</span></div>
      <nav className="workspace-nav" aria-label="Sections principales">
        {groups.map((group) => <div className="nav-group" key={group.num}>
          <Link href={group.href} onClick={closeOnMobile} title={group.label} aria-label={group.label} className={`nav-main ${group.links.some(link=>link.href===pathname) ? "nav-active" : ""}`}><span className="nav-icon">{group.icon}</span><span className="nav-text">{group.label}</span><span className="nav-num">{group.num}</span></Link>
          <div className="nav-sublinks">{group.links.map(link => <Link key={link.label} href={link.href} aria-current={pathname === link.href ? "page" : undefined} onClick={closeOnMobile}>{link.label}</Link>)}</div>
        </div>)}
        <div className="nav-divider" /><Link href="/recherches" onClick={closeOnMobile} title="Recherches" className={`nav-main ${pathname.startsWith("/recherches") || pathname.startsWith("/notes") ? "nav-active" : ""}`}><span className="nav-icon">✳</span><span className="nav-text">Recherches</span></Link>
      </nav>
      <div className="sidebar-footer"><span className="sidebar-footer-dot" /><div><strong>Projet en cours</strong><br /><span>Construire par étapes</span></div></div>
    </aside>
    <div className="workspace-content"><div className="workspace-mobilebar"><Link href="/" className="mobile-brand">ac<span>.</span> <small>Argumentaire civique</small></Link><button type="button" onClick={() => setExpanded(expanded !== true)} aria-expanded={expanded === true} aria-label={expanded ? "Fermer le menu" : "Ouvrir le menu"}>☰ <span>Menu</span></button></div><button type="button" className="sidebar-open" aria-label="Déplier le menu" onClick={() => setExpanded(true)}>›</button>{children}</div>
    {expanded && <button className="sidebar-scrim" aria-label="Fermer le menu" onClick={() => setExpanded(false)} />}
  </div>;
}
