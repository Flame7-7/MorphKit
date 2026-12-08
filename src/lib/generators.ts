import { exportImage, generateQr, surface } from "./image-tools";
import type { RunTool } from "../tools/types";

function sample(limit: number) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 0x100000000) throw new Error("Choose a range of up to 2³² values.");
  const pool = new Uint32Array(1);
  const max = 0x100000000 - 0x100000000 % limit;
  do { crypto.getRandomValues(pool); } while (pool[0] >= max);
  return pool[0] % limit;
}
const choose = <T,>(values: readonly T[]) => values[sample(values.length)];
function shuffled<T>(values: T[]) {
  for (let i = values.length - 1; i > 0; i--) { const j = sample(i + 1); [values[i],values[j]] = [values[j],values[i]]; }
  return values;
}
const words = "acorn atlas berry birch breeze cactus canyon cedar cherry clover comet coral crane dawn delta dune ember fern field flame flint frost grove gull harbor hazel heron hill iris jade juno kite lake larch lime lotus lunar maple marsh mist moss nebula ocean olive onyx orchid otter pebble pine plum pond quartz rain raven reed reef ridge river robin sage sand shell shore sky snow solar song spark spruce stone storm tide trail tulip umber vale wave west willow wind wren".split(" ");
const labels = (input: string) => [...new Set(input.split(/[,;\r\n]+/).map((word) => word.trim()).filter(Boolean))];
const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, "\\$&");
const wifiEscape = (value: string) => value.replace(/[\\;,:"]/g, "\\$&");
const charsets = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
const randomChars = (alphabet: string, size: number) => Array.from({length: size}, () => alphabet[sample(alphabet.length)]).join("");

function uuidv7() {
  const raw = crypto.getRandomValues(new Uint8Array(16));
  let millis = BigInt(Date.now());
  for (let i = 5; i >= 0; i--) { raw[i] = Number(millis & 255n); millis >>= 8n; }
  raw[6] = raw[6] & 15 | 112;
  raw[8] = raw[8] & 63 | 128;
  const s = [...raw].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join("-");
}
function ulid() {
  const code = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  function encode(n: bigint, length: number) {
    let value = n;
    let out = "";
    for (let i = 0; i < length; i++) { out = code[Number(value & 31n)] + out; value >>= 5n; }
    return out;
  }
  const random = crypto.getRandomValues(new Uint8Array(10)).reduce((value, byte) => value * 256n + BigInt(byte), 0n);
  return encode(BigInt(Date.now()), 10) + encode(random, 16);
}
const paragraph = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec aliquet lectus vitae nibh laoreet, at rutrum enim luctus. Sed blandit neque non elit dictum, quis porttitor urna ultricies.";
const textFile = (name: string, type: string, text: string) => new File([text],name,{type});
function utcDate(value: string) {
  const date = new Date(value + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(date.getTime()) || date.toISOString().slice(0,10) !== value) {
    throw new Error("Enter dates as YYYY-MM-DD.");
  }
  return date.getTime();
}

export const run: RunTool = async (step) => {
  const opts = step.options;
  const id: string = step.tool;
  let text: string;
  switch (id) {
    case "generateUuid": text = Array.from({length:Number(opts.count)}, () => crypto.randomUUID()).join("\n"); break;
    case "generateUuidV7": text = uuidv7(); break;
    case "generateUlid": text = ulid(); break;
    case "generateNanoid": text = randomChars(charsets, Number(opts.length)); break;
    case "generatePassword": {
      const sets = ["abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ","0123456789","!@#$%&*+-=?"];
      const required = sets.map((set) => randomChars(set,1));
      text = shuffled([...required,...randomChars(sets.join(""),Number(opts.length)-required.length)]).join(""); break;
    }
    case "generatePassphrase": text = Array.from({length:Number(opts.words)}, () => choose(words)).join("-"); break;
    case "generateNumber": {
      const min = Number(opts.min), max = Number(opts.max);
      if (max < min) throw new Error("The maximum must be at least the minimum.");
      text = String(min + sample(max-min+1)); break;
    }
    case "generateDice": text = Array.from({length:Number(opts.count)}, () => 1 + sample(Number(opts.sides))).join(", "); break;
    case "generateCoin": text = choose(["Heads","Tails"]); break;
    case "generatePick": text = choose(labels(String(opts.items))) ?? ""; break;
    case "generateTeams": {
      const players = shuffled(labels(String(opts.items)));
      const count = Number(opts.count);
      if (players.length < count) throw new Error("Provide at least one unique name per team.");
      text = Array.from({length:count}, (_, team) => "Team " + (team+1) + ": " + players.filter((_, i) => i % count === team).join(", ")).join("\n"); break;
    }
    case "generateSecretSanta": {
      const players = shuffled(labels(String(opts.items)));
      if (players.length < 3) throw new Error("Enter at least three different names.");
      text = players.map((name, i) => name + " → " + players[(i+1)%players.length]).join("\n"); break;
    }
    case "generateWifiQr": {
      const auth = String(opts.authentication);
      const payload = "WIFI:T:" + auth + ";S:" + wifiEscape(String(opts.name)) + ";P:" +
        (auth === "nopass" ? "" : wifiEscape(String(opts.password))) + ";;";
      return { kind:"images", files:[await generateQr(payload)] };
    }
    case "generateVcard":
    case "generateVcardQr": {
      const card = ["BEGIN:VCARD","VERSION:3.0","N:" + escape(String(opts.name)) + ";;;;","FN:" + escape(String(opts.name)),
        "EMAIL:" + escape(String(opts.email)),"TEL:" + escape(String(opts.phone)),"END:VCARD",""].join("\r\n");
      if (id === "generateVcardQr") return { kind:"images", files:[await generateQr(card)] };
      return {kind:"files",files:[textFile("contact.vcf","text/vcard",card)]};
    }
    case "generateCalendar": {
      const start = utcDate(String(opts.start));
      const ending = start + Number(opts.days) * 86400000;
      const token = (time: number) => new Date(time).toISOString().slice(0,10).replaceAll("-","");
      const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g,"");
      const event = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//MorphKit//Calendar//EN","BEGIN:VEVENT",
        "UID:" + crypto.randomUUID() + "@morphkit.local","DTSTAMP:" + stamp,"DTSTART;VALUE=DATE:" + token(start),
        "DTEND;VALUE=DATE:" + token(ending),"SUMMARY:" + escape(String(opts.title)),"END:VEVENT","END:VCALENDAR",""].join("\r\n");
      return {kind:"files",files:[textFile("event.ics","text/calendar",event)]};
    }
    case "generatePlaceholder": {
      const width = Number(opts.width), height = Number(opts.height);
      const { canvas,drawing } = surface(width,height);
      drawing.fillStyle = "#e9ebed"; drawing.fillRect(0,0,width,height);
      drawing.fillStyle = "#303840"; drawing.textAlign = "center"; drawing.textBaseline = "middle";
      drawing.font = Math.max(10,Math.round(Math.min(width,height) * .13)) + "px sans-serif";
      drawing.fillText(width + " × " + height, width/2,height/2,Math.max(4,width-12));
      return {kind:"images",files:[new File([await exportImage(canvas,"image/png",1)],"placeholder.png",{type:"image/png"})]};
    }
    case "generateFakeUsers": text = JSON.stringify(Array.from({length:Number(opts.count)}, (_, i) => {
      const username = choose(words) + "-" + choose(words) + "-" + (i+1);
      return { id:i+1, username, email:username+"@example.test" };
    }),null,2); break;
    case "generateRandomDate": {
      const start = utcDate(String(opts.start)), end = utcDate(String(opts.end));
      if (end < start) throw new Error("The end date must be on or after the start date.");
      text = new Date(start + sample((end-start)/86400000+1)*86400000).toISOString().slice(0,10); break;
    }
    case "generateLorem": text = Array.from({length:Number(opts.count)}, () => paragraph).join("\n\n"); break;
    case "generatePalette": text = Array.from({length:Number(opts.count)}, () => "#" + randomChars("0123456789abcdef",6)).join("\n"); break;
    default: throw new Error("Choose a generator.");
  }
  if (!text) throw new Error("Enter values in the settings.");
  return {kind:"text",text};
};
