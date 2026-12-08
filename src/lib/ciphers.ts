import { requireText, type RunTool } from "../tools/types";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const signals = ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.".split(" ");
const nato = "Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu".split(" ");

function byteText(value: string, radix: number, width: number) {
  return [...encoder.encode(value)].map((byte) => byte.toString(radix).padStart(width, "0")).join(" ");
}

function fromByteText(value: string, digits: RegExp, radix: number) {
  const parts = value.trim().split(/\s+/);
  if (!parts.every((part) => digits.test(part) && parseInt(part, radix) <= 255)) throw new Error("Enter valid byte codes separated by spaces.");
  try { return decoder.decode(Uint8Array.from(parts, (part) => parseInt(part, radix))); }
  catch { throw new Error("These byte codes do not contain valid UTF-8."); }
}

function shift(value: string, offset: (index: number, letter: number) => number) {
  let index = 0;
  return value.replace(/[a-z]/gi, (letter) => {
    const start = letter >= "a" ? 97 : 65;
    return String.fromCharCode(start + (offset(index++, letter.charCodeAt(0) - start) + 26) % 26);
  });
}

export const run: RunTool = async (step, data) => {
  const value = requireText(data);
  let text: string;
  const operation: string = step.tool;
  switch (operation) {
    case "morseEncode": text = value.toUpperCase().trim().split(/\s+/).map((word) =>
      [...word].map((letter) => signals[alphabet.indexOf(letter)] ?? "?").join(" ")).join(" / "); break;
    case "morseDecode": text = value.trim().split(/\s*\/\s*/).map((word) => word.split(/\s+/).map((signal) => {
      const decoded = alphabet[signals.indexOf(signal)];
      if (!decoded) throw new Error("Enter dots and dashes separated by spaces, with / between words.");
      return decoded;
    }).join("")).join(" "); break;
    case "binaryEncode": text = byteText(value, 2, 8); break;
    case "binaryDecode": text = fromByteText(value, /^[01]{8}$/, 2); break;
    case "hexEncode": text = byteText(value, 16, 2); break;
    case "hexDecode": text = fromByteText(value.trim().replace(/^(?:[a-f\d]{2}){2,}$/i, (all) => all.match(/../g)?.join(" ") ?? all), /^[a-f\d]{2}$/i, 16); break;
    case "octalEncode": text = byteText(value, 8, 3); break;
    case "octalDecode": text = fromByteText(value, /^[0-7]{1,3}$/, 8); break;
    case "asciiEncode":
      if (/[^\x00-\x7f]/.test(value)) throw new Error("Use ASCII characters only.");
      text = byteText(value, 10, 1); break;
    case "asciiDecode":
      if (value.trim().split(/\s+/).some((part) => Number(part) > 127)) throw new Error("ASCII numbers range from 0 to 127.");
      text = fromByteText(value, /^\d{1,3}$/, 10); break;
    case "rot13": text = shift(value, (_, code) => code + 13); break;
    case "caesar": text = shift(value, (_, code) => code + Number(step.options.shift)); break;
    case "atbash": text = shift(value, (_, code) => 25 - code); break;
    case "vigenere": {
      const keyword = String(step.options.key).toLowerCase().replace(/[^a-z]/g, "");
      if (!keyword) throw new Error("Enter a key with at least one English letter.");
      const direction = step.options.mode === "decode" ? -1 : 1;
      text = shift(value, (index, code) => code + direction * (keyword.charCodeAt(index % keyword.length) - 97));
      break;
    }
    case "leetspeak": text = value.replace(/[aeiost]/gi, (char) => ({ a:"4", e:"3", i:"1", o:"0", s:"5", t:"7" })[char.toLowerCase()] ?? char); break;
    case "natoAlphabet": text = value.toUpperCase().trim().split(/\s+/).map((word) =>
      [...word].map((char) => nato[char.charCodeAt(0) - 65] ?? char).join(" ")).join(" / "); break;
    case "pigLatin": text = value.replace(/[a-z]+/gi, (word) => /^[aeiou]/i.test(word) ? word + "way" :
      word.replace(/^([^aeiouy]+)(.*)$/i, "$2$1") + "ay"); break;
    case "unicodeEscape": text = [...value].map((char) => {
      const code = char.codePointAt(0)!;
      return code > 0xffff ? "\\u{" + code.toString(16) + "}" : "\\u" + code.toString(16).padStart(4, "0");
    }).join(""); break;
    case "unicodeUnescape": text = value.replace(/\\u(?:\{([\da-f]{1,6})\}|([\da-f]{4}))/gi, (_, long, short) => {
      const point = parseInt(long ?? short, 16);
      if (point > 0x10ffff) throw new Error("A Unicode escape is outside the valid range.");
      return String.fromCodePoint(point);
    }); break;
    default: throw new Error("Choose an encoding.");
  }
  return { kind: "text", text };
};
