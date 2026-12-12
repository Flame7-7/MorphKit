"use client";

import { useMemo } from "react";
import { contrastRatio, MAX_SOURCE } from "@/lib/studio-text";
import type { Project } from "./text-studio";

const starter = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">\n' +
  '  <rect x="50" y="20" width="140" height="140" rx="40" fill="#183d37"/>\n' +
  '  <path d="M86 117V63L120 96L154 63V117" stroke="#a5f2cd" fill="none" stroke-linejoin="round" stroke-width="12"/>\n</svg>';

const tags = new Set("svg title desc g path line polyline polygon rect circle ellipse text tspan defs linearGradient radialGradient stop".split(" "));
const attrs = new Set(("viewBox preserveAspectRatio x y cx cy r rx ry x1 y1 x2 y2 width height points d transform fill fill-rule " +
  "opacity fill-opacity stroke-width stroke-linejoin stroke-linecap stroke-dasharray stroke-dashoffset stroke-opacity stroke " +
  "font-family font-size font-weight text-anchor dominant-baseline id gradientTransform gradientUnits offset stop-color stop-opacity").split(" "));

function graphic(source:string) {
  if (/<[!?]/.test(source)) throw new Error("Use inline SVG without declarations, entities or comments.");
  const xml = new DOMParser().parseFromString(source,"image/svg+xml");
  const root = xml.documentElement;
  if (root.tagName!=="svg" || xml.querySelector("parsererror")) throw new Error("Check SVG tags, attributes and quotes.");
  const shapes = Array.from(xml.querySelectorAll("*"));
  if (shapes.length>1500) throw new Error("Use up to 1,500 SVG elements.");
  for (const shape of shapes) {
    if (!tags.has(shape.tagName)) throw new Error("Unsupported SVG element “"+shape.tagName+"”. Use simple inline shapes.");
    for (const field of Array.from(shape.attributes)) {
      if (shape===root && field.name==="xmlns" && field.value==="http://www.w3.org/2000/svg") continue;
      if (!attrs.has(field.name) || /[\\{};<>@]|\/\*/.test(field.value) ||
        /url\s*\(/i.test(field.value) && !/^url\(#[\w.-]+\)$/.test(field.value)) {
        throw new Error("Unsupported SVG attribute “"+field.name+"”. Use presentation attributes and local colors.");
      }
    }
  }
  root.setAttribute("xmlns","http://www.w3.org/2000/svg");
  return {xml,source:new XMLSerializer().serializeToString(xml),shapes};
}

function SvgEditor({source,change,save}:Project) {
  const result = useMemo(()=>{
    try { return graphic(source); }
    catch (e) { return {error:e instanceof Error ? e.message : "Invalid SVG."}; }
  },[source]);
  return <>
    <div className="tb-split">
      <label className="tb-field">SVG source<textarea rows={12} spellCheck={false} value={source} maxLength={MAX_SOURCE}
        className="tb-code" onChange={e=>change(e.target.value)} /></label>
      <div className="tb-field">Preview
        {!source ? <button type="button" onClick={()=>change(starter)}>Start with an example</button> :
          "error" in result ? <p role="alert">{result.error}</p> : <div className="tb-swatch">
            <img alt="SVG preview" src={"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(result.source)} />
          </div>}
      </div>
    </div>
    <small>Use inline shapes, text and gradients. External assets, scripts and styles are disabled.</small>
    {"shapes" in result && <div className="tb-row">
      {(["fill","stroke","stop-color"] as const).flatMap(attr=>result.shapes.map((shape,index)=>{
        const color = shape.getAttribute(attr);
        if (!color || !/^#[\da-f]{6}$/i.test(color)) return null;
        return <label key={attr+index}>{shape.tagName} {index} {attr}<input type="color" value={color}
          onChange={e=>{
            shape.setAttribute(attr,e.target.value);
            change(new XMLSerializer().serializeToString(result.xml));
          }} /></label>;
      })).filter(Boolean).slice(0,12)}
      <button type="button" onClick={()=>save("drawing.svg",result.source,"image/svg+xml")}>Export SVG</button>
    </div>}
  </>;
}

function color(value:string, fallback:string) {
  return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function Gradient({settings, configure, save}:Project) {
  const rotation = Math.min(360,Math.max(0,Number(settings.angle ?? 125) || 0));
  const radial = settings.type==="radial";
  const colors = [color(settings.first,"#153e31"), color(settings.last,"#a8f3be")];
  const middle = color(settings.middle,"#4b9989");
  const stops = settings.triplet==="true" ? [colors[0],middle,colors[1]] : colors;
  const css = (radial?"radial-gradient(circle, ":"linear-gradient("+rotation+"deg, ")+stops.join(", ")+")";
  return <>
    <div className="tb-swatch" role="img" aria-label="Gradient preview" style={{backgroundImage:css}}/>
    <div className="tb-row">
      <label>Shape<select value={radial?"radial":"linear"} onChange={e=>configure({type:e.target.value})}>
        <option value="linear">Linear</option><option value="radial">Radial</option>
      </select></label>
      {!radial && <label>Angle {rotation}°<input type="range" min={0} max={360} value={rotation}
        onChange={e=>configure({angle:e.target.value})}/></label>}
      <label>Start<input type="color" value={colors[0]} onChange={e=>configure({first:e.target.value})}/></label>
      {stops.length===3 && <label>Middle<input type="color" value={middle} onChange={e=>configure({middle:e.target.value})}/></label>}
      <label>End<input type="color" value={colors[1]} onChange={e=>configure({last:e.target.value})}/></label>
      <button type="button" onClick={()=>configure({triplet:String(stops.length===2)})}>{stops.length===3?"Remove middle":"Add middle"}</button>
    </div>
    <code className="tb-pane">background: {css};</code>
    <div className="tb-row">
      <button type="button" onClick={()=>save("gradient.css",".gradient {\n  background: "+css+";\n}\n","text/css")}>Export gradient CSS</button>
    </div>
  </>;
}

function Contrast({settings, configure, save}:Project) {
  const foreground = color(settings.foreground,"#192922");
  const background = color(settings.background,"#c2f6d6");
  const ratio = contrastRatio(foreground,background);
  return <>
    <div className="tb-swatch" style={{backgroundColor:background,color:foreground}}>
      <div><strong style={{fontSize:24,lineHeight:"32px"}}>A clearer view</strong><p>A sample at normal text size.</p></div>
    </div>
    <div className="tb-row">{(["foreground","background"] as const).map(name=>{
      const label = name==="foreground"?"Text":"Background";
      const selected = name==="foreground"?foreground:background;
      return <div key={name} className="tb-row">
        <label>{label}<input type="color" value={selected} onChange={e=>configure({[name]:e.target.value})}/></label>
        <input aria-label={label+" hex"} maxLength={7} size={8} value={settings[name] ?? selected} spellCheck={false}
          aria-invalid={selected!==(settings[name] ?? selected)} onChange={e=>configure({[name]:e.target.value})} />
      </div>;
    })}</div>
    {foreground!==(settings.foreground ?? foreground) || background!==(settings.background ?? background) ?
      <p role="alert">Enter colors as six hexadecimal digits with a leading #.</p> : <>
      <output>{ratio.toFixed(2)}:1 · Normal text {ratio>=7?"AAA":ratio>=4.5?"AA":"fails AA"} · Large text {ratio>=4.5?"AAA":ratio>=3?"AA":"fails AA"}</output>
      <div className="tb-row">
        <button type="button" onClick={()=>configure({background:foreground,foreground:background})}>Swap colors</button>
        <button type="button" onClick={()=>save("contrast.css",".sample {\n  color: "+foreground+";\n  background-color: "+background+";\n}\n","text/css")}>Export color CSS</button>
      </div>
    </>}
  </>;
}

export default function Design(props:Project) {
  const options = ["Gradient builder","SVG editor","Contrast checker"];
  const active = options.find(name=>name===props.settings.panel) ?? (props.source ? options[1] : options[0]);
  return <section className="tb-stack" aria-label="Design editor">
    <div className="tb-row">{options.map(panel=><button key={panel} type="button"
      aria-pressed={active===panel} onClick={()=>props.configure({panel})}>{panel}</button>)}</div>
    {active===options[0] ? <Gradient {...props}/> : active===options[1] ? <SvgEditor {...props}/> : <Contrast {...props}/>}
  </section>;
}
