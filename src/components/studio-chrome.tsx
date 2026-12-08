import { starterCommands } from "./starter-commands";

export function StudioHeader({ total, onBrowse }: { total: number; onBrowse: () => void }) {
  return <header className="studio-header">
    <a href="/" className="studio-brand">
      <span className="brand-mark" aria-hidden="true" />
      MorphKit
    </a>
    <button className="catalog-button" type="button" aria-haspopup="dialog" onClick={onBrowse}>
      <span className="catalog-icon" aria-hidden="true" />
      Browse all {total} tools
      <kbd aria-hidden="true">/</kbd>
    </button>
  </header>;
}

export function StudioHero({ onDemo }: { onDemo: () => void }) {
  return <div className="studio-hero">
    <div className="hero-copy">
      <h1>A toolbox that <em>takes shape.</em></h1>
      <p>Describe what you want to do. MorphKit brings up the right tools and processes your files on this device.</p>
      <button className="demo-button" type="button" onClick={onDemo}>
        <span className="play-icon" aria-hidden="true" />Try the demo
      </button>
    </div>
    <div className="hero-art" aria-hidden="true">
      <div className="art-orbit" />
      <figure className="art-photo original">
        {/* The bundled demo photo doubles as the input for this illustration. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/portrait.webp" alt="" decoding="async" />
        <figcaption>Original</figcaption>
      </figure>
      <figure className="art-photo mono">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/portrait.webp" alt="" decoding="async" />
        <figcaption>Monochrome</figcaption>
      </figure>
      <span className="art-spark">✦</span>
    </div>
  </div>;
}

export function CommandMark() {
  return <span className="command-mark" aria-hidden="true">›_</span>;
}

export function StudioExamples({ onExample }: { onExample: (command: string) => void }) {
  return <section className="studio-examples" aria-label="Example commands">
    <h2>Quick actions</h2>
    <div className="example-grid">
      {starterCommands.map(([label, example, category]) => <button className="example-card" type="button" key={label}
        data-category={category} aria-label={label} onClick={() => onExample(example)}>
        <span className="example-category" aria-hidden="true">{category}</span>
        <span className="example-title">{label}</span>
        <span className="example-arrow" aria-hidden="true">↗</span>
      </button>)}
    </div>
  </section>;
}
