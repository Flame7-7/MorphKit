import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { toolIds, toolDetails } from "../src/lib/tools.ts";

const chosen = [...toolIds];
for (let index = chosen.length - 1; index > 0; index--) {
  const pick = randomInt(index + 1);
  [chosen[index], chosen[pick]] = [chosen[pick], chosen[index]];
}
const tasks = chosen.slice(0, 30).map((id) => ({ id, description: toolDetails(id).description }));
const data = JSON.stringify(tasks).replaceAll("<", "\\u003c");
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MorphKit human benchmark</title>
<style>body{font:1rem/1.5 system-ui;max-width:42rem;margin:auto;padding:1rem;color-scheme:light dark}
label{display:block;margin:.75rem 0}input,textarea{display:block;width:100%;box-sizing:border-box;font:inherit;padding:.4rem}
button{font:inherit;padding:.5rem;margin-top:1rem}small{display:block}</style>
<h1>MorphKit human benchmark</h1>
<p>Write the command you would naturally type for each task. You can skip anything you would not ask for.</p>
<form><ol id="tasks"></ol>
<label>What else would you try?<textarea id="other" rows="4" maxlength="5000"></textarea></label>
<button type="submit">Export human-phrasings.json</button></form>
<script type="application/json" id="data">${data}</script>
<script>
const tasks = JSON.parse(document.getElementById("data").textContent);
const list = document.getElementById("tasks");
const inputs = tasks.map(({description}) => {
  const item = document.createElement("li");
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.maxLength = 500;
  input.autocomplete = "off";
  label.append(description, input);
  item.append(label);
  list.append(item);
  return input;
});
document.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const cases = tasks.flatMap(({id}, i) => {
    const prompt = inputs[i].value.trim();
    return prompt ? [{prompt, expected:[id]}] : [];
  });
  const blob = new Blob([JSON.stringify({cases, whatElse:document.getElementById("other").value.trim()}, null, 2)], {type:"application/json"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "human-phrasings.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
</script></html>`;

const port = Number(process.env.MORPHKIT_BENCH_PORT ?? 7320);
createServer((request, response) => {
  if (request.method !== "GET" || request.url !== "/bench") {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(html);
}).listen(port, "127.0.0.1", () => console.log("Human benchmark at http://127.0.0.1:" + port + "/bench"));
