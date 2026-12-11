import { performance } from "node:perf_hooks";

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function camera(page, square, slow) {
  await page.addStyleTag({ content: `
    html { scrollbar-width:none }
    ::-webkit-scrollbar { display:none }
    nextjs-portal { display:none !important }
    .sentence-stage { width:min(${square ? 656 : 760}px, calc(100vw - 56px)); }
    .sentence-stage:has(.sentence-controls) { padding-top:57px }
    .command-row { height:auto; min-height:56px; padding-block:12px }
    ${slow ? ".editor-frame { font-size:23px; line-height:30px }" : ""}
    .sentence-editor,.idle-sentence { white-space:pre-wrap; overflow-wrap:anywhere; mask-image:none; padding-inline-end:0 }
    .compare-image { height:${square ? 183 : 207}px }
    .workspace-footer { visibility:hidden }
    #launch-caption,#launch-speed,#launch-offline { position:fixed; z-index:1000; color:#fff;
      background:rgba(18,18,18,.92); font:500 22.667px/1.25 Inter,system-ui,sans-serif;
      border-radius:100px; padding:9px 18px; pointer-events:none; }
    #launch-caption { bottom:26px; left:50%; transform:translateX(-50%); text-align:center; width:max-content;
      max-width:90vw; opacity:0; transition:opacity 200ms ease; }
    #launch-speed,#launch-offline { font-size:15px; top:72px; right:24px; }
    #launch-speed { top:115px }
    ${square ? "#launch-offline { top:18px; right:116px } #launch-speed { top:18px; right:205px }" : ""}
    #launch-pointer { position:fixed; z-index:1100; inset:0 auto auto 0; width:28px; height:33px;
      pointer-events:none; filter:drop-shadow(0 2px 2px #0005); }
    #launch-pointer i { position:absolute; border:2px solid #74746f; width:30px; height:30px; border-radius:50%;
      top:-11px; left:-11px; opacity:0; }
    #launch-drop { display:none; position:absolute; top:22px; left:24px; width:46px; height:46px;
      object-fit:cover; outline:2px solid white; border-radius:7px; }
    #launch-end { position:fixed; inset:0; z-index:1200; display:grid; place-items:center;
      background:var(--page); color:var(--ink); text-align:center; padding:32px; font-family:Inter,system-ui,sans-serif; }
    #launch-end header { display:flex; justify-content:center; align-items:center; gap:12px; margin-bottom:24px;
      font-size:34px; font-weight:500; }
    #launch-end h1 { max-width:560px; font-size:36px; line-height:1.15; margin:0 auto 16px; }
    #launch-end p { color:var(--muted); font-size:19px; line-height:1.5; }
    #launch-end .launch-links { margin-top:26px; }
  ` });
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", `
      <div id="launch-caption" aria-hidden="true"></div>
      <div id="launch-speed" hidden>4×</div><div id="launch-offline" hidden>Offline</div>
      <div id="launch-pointer" aria-hidden="true"><i></i>
        <svg viewBox="0 0 28 33" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 2.5v24l6.4-6 4.6 10 4-1.9-4.5-9.5 9 .1Z" fill="#161616" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/>
        </svg><img id="launch-drop" alt="">
      </div>`);
    const badge = document.querySelector("#launch-offline");
    const connection = () => { badge.hidden = navigator.onLine; };
    addEventListener("online", connection);
    addEventListener("offline", connection);
    connection();
  });

  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let first = false;
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    void cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => undefined);
    frames.push({ image: Buffer.from(data, "base64"), time: (metadata.timestamp ?? Date.now() / 1000) * 1000 });
    first = true;
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 94, maxWidth: square ? 1080 : 1920, maxHeight: 1080 });
  for (let retry = 0; !first && retry < 60; retry++) await wait(50);
  if (!first) throw new Error("Chromium produced no screencast frames.");
  let current = { x: 70, y: 120 };
  async function pointer(x, y) {
    await page.mouse.move(x, y);
    await page.locator("#launch-pointer").evaluate((element, pos) => {
      element.style.transform = `translate(${pos.x}px,${pos.y}px)`;
    }, { x, y });
    current = { x, y };
  }
  await pointer(square ? 105 : 240, 184);
  async function move(x, y, duration = 340) {
    const from = current;
    const start = performance.now();
    for (;;) {
      const t = Math.min(1, (performance.now() - start) / duration);
      const eased = t * t * (3 - 2 * t);
      await pointer(from.x + (x - from.x) * eased, from.y + (y - from.y) * eased);
      if (t === 1) break;
      await wait(13);
    }
  }
  async function ripple() {
    await page.locator("#launch-pointer i").evaluate((i) => {
      i.animate([{ opacity: .65, scale: .65 }, { opacity: 0, scale: 1.4 }], { duration: 360, easing: "ease-out" });
    });
  }
  async function click(locator) {
    await locator.click({ trial: true });
    const box = await locator.boundingBox();
    if (!box) throw new Error("Camera could not locate click target.");
    await move(box.x + box.width / 2, box.y + box.height / 2);
    await ripple();
    await locator.click();
  }
  async function caption(value) {
    await page.locator("#launch-caption").evaluate((element, label) => {
      element.textContent = label;
      element.style.opacity = label ? "1" : "0";
    }, value);
  }
  async function endCard(site) {
    await page.evaluate((site) => {
      const card = document.createElement("section");
      card.id = "launch-end";
      card.innerHTML = `<div><header><img src="/icon.svg" width="48" height="48" alt="">MorphKit</header>
        <h1>A command bar that becomes the tool you meant.</h1>
        <p>Runs 100% in your browser</p><p class="launch-links"><span></span>github.com/Flame7-7/MorphKit</p></div>`;
      if (site) card.querySelector("span").append(site, document.createElement("br"));
      document.body.append(card);
    }, site);
  }
  return { frames, move, click, ripple, caption, endCard, stop: () => cdp.send("Page.stopScreencast") };
}
