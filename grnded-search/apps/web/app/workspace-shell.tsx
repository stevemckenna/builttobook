import type { ReactNode } from "react";

const AREAS: { label: string; href?: string; note?: string }[] = [
  { label: "Portfolio", href: "/portfolio" },
  { label: "Opportunities", note: "Phase 1" },
  { label: "Production", note: "Phase 2" },
  { label: "Evidence & Visibility", note: "Phase 2-3" },
  { label: "Client Reports", note: "Phase 3" },
];

export function WorkspaceShell(props: { active: string; title: string; user: string; children: ReactNode }) {
  return (
    <div className="shell">
      <nav className="nav" aria-label="Workspace">
        <h1>Grnded Search</h1>
        <ul>
          {AREAS.map((a) => (
            <li key={a.label}>
              {a.href ? (
                <a href={a.href} aria-current={a.label === props.active ? "page" : undefined}>
                  {a.label}
                </a>
              ) : (
                <span aria-disabled="true">
                  {a.label}
                  <small>{a.note}</small>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <main className="main">
        <div className="topbar">
          <h2>{props.title}</h2>
          <div className="who">
            <span>{props.user}</span>
            <form method="post" action="/api/dev-session">
              <input type="hidden" name="signout" value="1" />
              <button className="secondary" type="submit">
                Switch user
              </button>
            </form>
          </div>
        </div>
        <p className="banner">
          Local development build. All data is synthetic and every external provider is a mock. Nothing here calls a
          real search engine, crawls a real site, or publishes anything.
        </p>
        {props.children}
      </main>
    </div>
  );
}
