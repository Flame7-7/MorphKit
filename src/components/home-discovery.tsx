"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { quickTools } from "@/data/quick-tools";
import type { ToolId } from "@/lib/tools";
import { recipes } from "@/data/recipes";

export function useConnection() {
  const [online, setOnline] = useState<boolean>();
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    addEventListener("online", update);
    addEventListener("offline", update);
    return () => { removeEventListener("online", update); removeEventListener("offline", update); };
  }, []);
  return online;
}

const artwork = {
  "Instagram-ready photo": <><rect x="7" y="7" width="27" height="27" rx="7" /><circle cx="20.5" cy="20.5" r="6.5" /><circle cx="29" cy="12.5" r="1" fill="currentColor" /></>,
  "Shrink a PDF for email": <><path d="M5 14 20 5l15 9v17H5z" /><path d="M5 15l15 10 15-10M5 31l11-9m19 9L24 22" /></>,
  "Combine PDFs": <><path d="M11 11H5v24h19v-4" /><path d="M14 4h13l7 7v17H14zM27 4v7h7M19 17h10m-10 5h7" /></>,
  "Make a sticker": <><path d="M34 20A14 14 0 1 0 20 34q14-1 14-14ZM20 34q8-2 5-11 6 2 9-3" /><path d="M14 16v2m7-2v2m-8 4q4 5 8 1" /></>,
  "Passport photo size": <><rect x="8" y="4" width="24" height="32" rx="3" /><circle cx="20" cy="15" r="5" /><path d="M12 30q1-7 8-7t8 7z" /></>,
  "Extract text from a screenshot": <><path d="M5 13V6h7m16 0h7v7m0 14v7h-7m-16 0H5v-7M13 16v-3h14v3m-7-3v14m-4 0h8" /></>,
};

const topics = Object.keys(quickTools) as (keyof typeof quickTools)[];

export function HomeLinks({ open, choose }: { open: (command: string) => void; choose: (id: ToolId) => void }) {
  const [topic, setTopic] = useState<keyof typeof quickTools | "Recipes">("Recipes");
  useEffect(()=>{
    const update=()=>{try{
      const saved=localStorage.getItem("morphkit-home-topic");
      if(saved)setTopic(topics.find(name=>name===saved)??"Recipes");
    }catch{/* Keep Recipes. */}};
    update();window.addEventListener("studio-home",update);
    return ()=>window.removeEventListener("studio-home",update);
  },[]);
  const online = useConnection();
  return <>
    <div className="trust-line">
      <span title="Disconnect your wifi, it still works">
        <i aria-hidden="true" data-online={online} />Offline<span className="sr-only" role="status">
          {online === undefined ? "" : online ? "Browser connected to the network" : "Browser disconnected from the network"}
        </span>
      </span>
      <span aria-hidden="true">·</span><span>No uploads</span><span aria-hidden="true">·</span>
      <a href="https://github.com/Flame7-7/MorphKit">Open source</a>
    </div>
    <section className="home-recipes" aria-label="Try one">
      <header className="topic-bar">
        <h2>Try one</h2>
        <select aria-label="Quick tool category" value={topic} onChange={e => setTopic(topics.find(name => name === e.target.value) ?? "Recipes")}>
          <option>Recipes</option>{topics.map(name => <option key={name}>{name}</option>)}
        </select>
        <nav aria-label="Quick tool categories">
          <button type="button" aria-pressed={topic === "Recipes"} onClick={() => setTopic("Recipes")}>Recipes</button>
          {topics.map(name => <button key={name} type="button" aria-pressed={topic === name} onClick={() => setTopic(name)}>{name}</button>)}
        </nav>
      </header>
      {topic !== "Recipes" ? <ul className="topic-list">
        {quickTools[topic].map(([id,label,hint]) => <li key={id}>
          <button type="button" onClick={() => choose(id)}><strong>{label}</strong><small>{hint}</small></button>
        </li>)}
      </ul> : <div>{recipes.map(({ title, command }) =>
        <button key={title} type="button" onClick={() => open(command)}>
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" fill="none">
            <g transform="translate(-3 2) rotate(-10 20 20)" opacity=".18" fill="currentColor">{artwork[title]}</g>
            <g fill="var(--bar)">{artwork[title]}</g>
          </svg>
          {title}
        </button>)}</div>}
    </section>
  </>;
}

type DiscoveryProps = { open: (command: string, category?: boolean) => void; stars?: number };

export function LazyDiscovery(props: DiscoveryProps) {
  const boundary = useRef<HTMLDivElement>(null);
  const [Content, setContent] = useState<ComponentType<DiscoveryProps>>();
  useEffect(() => {
    if (!boundary.current) return;
    let alive = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void import("./discovery-sections").then(({ DiscoverySections }) => {
        if (alive) setContent(() => DiscoverySections);
      }).catch(() => undefined);
    }, { threshold: 0.5 });
    observer.observe(boundary.current);
    return () => { alive = false; observer.disconnect(); };
  }, []);
  return <div className="home-discovery" ref={boundary}>{Content && <Content {...props} />}</div>;
}
