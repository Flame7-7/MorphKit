import { toolDetails, toolIds, type ToolId } from "@/lib/tools";
import { parsePlan } from "@/lib/workflow";

const aliases: Record<string,string> = {
  millimeter:"mm", centimeter:"cm", meter:"m", kilometer:"km", metre:"m", kilometre:"km",
  mile:"mi", inch:"in", inches:"in", foot:"ft", feet:"ft", yard:"yd",
  gram:"g", kilogram:"kg", kilo:"kg", milligram:"mg", pound:"lb", lbs:"lb", ounce:"oz",
  seconds:"s", second:"s", sec:"s", minute:"min", hour:"h", hr:"h", millisecond:"ms",
  liter:"l", litre:"l", milliliter:"ml", gallon:"gal (US)", "fl oz":"fl oz (US)",
  cup:"cup (US)", tablespoon:"tbsp (US)", teaspoon:"tsp (US)", tsp:"tsp (US)", tbsp:"tbsp (US)",
  c:"°C", celsius:"°C", f:"°F", fahrenheit:"°F", kelvin:"K",
  byte:"B", kilobyte:"KB", megabyte:"MB", gigabyte:"GB", terabyte:"TB",
  kph:"km/h", kmh:"km/h", "square feet":"ft²", "square meters":"m²", hectare:"ha",
  degree:"deg", radian:"rad", watt:"W", kilowatt:"kW", joule:"J", calorie:"cal",
};

export const conversionPattern = /^(\s*(?:convert\s+)?)([+-]?(?:\d+(?:\.\d+)?|\.\d+))(\s*)(.{1,24}?)(\s+(?:to|in|into)\s+)(.{1,24}?)([?.]?\s*)$/i;
const converters = toolIds.filter(id => id.startsWith("unit") || id === "calcCelsius");
export function isConversion(id?: ToolId) {
  return id !== undefined && converters.includes(id);
}

function resolveUnit(value: string, units: readonly string[]) {
  const key = value.toLowerCase().replace(/^degrees?\s+/, "").replace("²","2").replace("³","3");
  for (const candidate of key.length > 2 ? [key, key.replace(/s$/, "")] : [key]) {
    const alias = Object.hasOwn(aliases,candidate) && aliases[candidate];
    const found = units.find(unit => unit === alias ||
      unit.toLowerCase().replace("²","2").replace("³","3") === candidate);
    if (found) return found;
  }
}

export function inlineConversion(command: string) {
  const match = conversionPattern.exec(command);
  if (!match) return;
  for (const tool of converters) {
    const { from, to } = toolDetails(tool).fields;
    if (from.type !== "select" || to.type !== "select") continue;
    const a = resolveUnit(match[4], from.values);
    const b = resolveUnit(match[6], to.values);
    if (a && b) return { plan: parsePlan({ steps: [{ tool, options: { from:a, to:b } }] }), text:match[2] };
  }
}
