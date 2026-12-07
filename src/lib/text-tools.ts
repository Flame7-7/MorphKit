import type { Step } from "./workflow";

function formatJson(text: string, indent: number) {
  try {
    JSON.parse(text);
  } catch {
    throw new Error("Enter valid JSON with quoted keys and no trailing commas.");
  }
  const tokens = text.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g) ?? [];
  if (!indent) return tokens.join("");
  const output: string[] = [];
  let depth = 0;
  let padding = 0;
  const newline = () => {
    padding += 1 + indent * depth;
    if (padding > 2_000_000) throw new Error("The formatted JSON exceeds the output size limit.");
    return "\n" + " ".repeat(indent * depth);
  };
  // Format the original tokens so large integers and number notation survive round trips.
  for (const [index, token] of tokens.entries()) {
    const previous = tokens[index - 1];
    if (token === "{" || token === "[") {
      output.push(token);
      depth++;
      if (tokens[index + 1] !== "}" && tokens[index + 1] !== "]") output.push(newline());
    } else if (token === "}" || token === "]") {
      depth--;
      if (previous !== "{" && previous !== "[") output.push(newline());
      output.push(token);
    } else if (token === ",") {
      output.push(",", newline());
    } else {
      output.push(token === ":" ? ": " : token);
    }
    if (depth > 200) throw new Error("This JSON exceeds the formatter’s nesting limit of 200 levels.");
  }
  return output.join("");
}

export async function runText(step: Step, text: string): Promise<string> {
  const lines = () => text ? text.split(/\r\n|[\r\n]/) : [];
  switch (step.tool) {
    case "textCount": {
      const words = new Intl.Segmenter(undefined, { granularity: "word" });
      const characters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
      let wordCount = 0;
      let characterCount = 0;
      for (const segment of words.segment(text)) if (segment.isWordLike) wordCount++;
      for (const segment of characters.segment(text)) characterCount++;
      return ["Words: " + wordCount, "Characters: " + characterCount, "Lines: " + lines().length].join("\n");
    }
    case "textUppercase": return text.toUpperCase();
    case "textLowercase": return text.toLowerCase();
    case "textUnique": return [...new Set(lines())].join("\n");
    case "textSort": return lines().sort(new Intl.Collator().compare).join("\n");
    case "jsonFormat": return formatJson(text, Number(step.options.indent));
    case "jsonMinify": return formatJson(text, 0);
    case "base64Encode": {
      const bytes = new TextEncoder().encode(text);
      let binary = "";
      for (let start = 0; start < bytes.length; start += 8192) {
        binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
      }
      return btoa(binary);
    }
    case "base64Decode": {
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(text), (char) => char.charCodeAt(0)));
      } catch {
        throw new Error("Enter Base64 that decodes to valid UTF-8 text.");
      }
    }
    case "sha256": {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }
    default: throw new Error("Choose a text tool.");
  }
}
