import { requireText, type Options, type RunTool } from "../tools/types";

export const units: Record<string, Record<string, number>> = {
  unitLength: { mm: .001, cm: .01, m: 1, km: 1000, in: .0254, ft: .3048, yd: .9144, mi: 1609.344 },
  unitMass: { mg: .001, g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237, tonne: 1_000_000 },
  unitVolume: { ml: .001, l: 1, "m³": 1000, "fl oz (US)": .0295735295625, "gal (US)": 3.785411784 },
  unitArea: { "cm²": .0001, "m²": 1, "km²": 1e6, "ft²": .09290304, acre: 4046.8564224, ha: 10000 },
  unitSpeed: { "m/s": 1, "km/h": 1 / 3.6, mph: .44704, knot: 1852 / 3600 },
  unitTime: { ms: .001, s: 1, min: 60, h: 3600, day: 86400, week: 604800 },
  unitDataSize: { B: 1, KB: 1000, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824 },
  unitPressure: { Pa: 1, kPa: 1000, bar: 100000, atm: 101325, psi: 6894.757293168, torr: 101325 / 760 },
  unitEnergy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, kWh: 3600000, "eV": 1.602176634e-19 },
  unitPower: { W: 1, kW: 1000, MW: 1e6, hp: 745.699871582 },
  unitAngle: { deg: Math.PI / 180, rad: 1, grad: Math.PI / 200, turn: 2 * Math.PI },
  unitCooking: { ml: 1, "tsp (US)": 4.92892159375, "tbsp (US)": 14.78676478125, "cup (US)": 236.5882365, "cup (metric)": 250, l: 1000 },
};

type Calc = (values: number[], options: Options) => number | string;
const parseList = (text: string) => {
  const tokens = text.trim().split(/[\s,;]+/u);
  if (tokens.length > 10000 || tokens.some((token) => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i.test(token))) {
    throw new Error("Enter up to 10,000 numbers separated by spaces, commas, or lines.");
  }
  const values = tokens.map((token) => Number(token.replace(/%$/, "")));
  if (values.some((value) => !Number.isFinite(value))) throw new Error("Enter finite numbers.");
  return values;
};
const show = (value: number) => {
  if (!Number.isFinite(value)) throw new Error("The calculation has no finite result. Check for zero divisors.");
  return String(Number(value.toPrecision(12)));
};
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
const mean = (values: number[]) => total(values) / values.length;
const ordered = (values: number[]) => [...values].sort((a, b) => a - b);
const percent = (value: number) => show(value) + "%";
const boundedInt = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error("Enter a whole number from " + min + " to " + max + ".");
  return n;
};
const positive = (n: number) => {
  if (n <= 0) throw new Error("Use a value greater than zero.");
  return n;
};
const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : Math.abs(a);
const factors = (n: number) => {
  let rest = boundedInt(n, 2, 1_000_000_000);
  const found = [];
  for (let factor = 2; factor * factor <= rest; factor += factor === 2 ? 1 : 2) {
    while (rest % factor === 0) { found.push(factor); rest /= factor; }
  }
  if (rest > 1) found.push(rest);
  return found;
};
function ratio(a: number, b: number) {
  boundedInt(a, 1, Number.MAX_SAFE_INTEGER);
  boundedInt(b, 1, Number.MAX_SAFE_INTEGER);
  const divisor = gcd(a, b);
  return a / divisor + ":" + b / divisor;
}
function mode(values: number[]) {
  const counts = new Map<number, number>();
  let maximum = 0;
  for (const value of values) {
    const count = (counts.get(value) ?? 0) + 1;
    counts.set(value, count);
    maximum = Math.max(maximum, count);
  }
  return maximum === 1 ? "No repeated values" : ordered([...counts.keys()].filter((value) => counts.get(value) === maximum)).join(", ");
}
function wholeCounts(values: number[]) {
  return values.map((v) => boundedInt(v, 0, Number.MAX_SAFE_INTEGER));
}

const calc: Record<string, [arity: number | null, calculate: Calc]> = {
  calcPercentageOf: [2, ([rate, value]) => value * rate / 100],
  calcPercentageChange: [2, ([old, next]) => percent(100 * (next - old) / Math.abs(old))],
  calcWhatPercent: [2, ([part, all]) => percent(100 * part / all)],
  calcTip: [2, ([bill, rate]) => "Tip: " + show(bill * rate / 100) + "\nTotal: " + show(bill * (1 + rate / 100))],
  calcDiscount: [2, ([bill, rate]) => bill * (1 - rate / 100)],
  calcTax: [2, ([price, rate]) => price * (1 + rate / 100)],
  calcTaxExclusive: [2, ([price, rate]) => price / (1 + rate / 100)],
  calcLoan: [3, ([principal, annual, months]) => {
    const rate = annual / 1200;
    const length = boundedInt(months, 1, 1200);
    if (principal < 0 || annual < 0) throw new Error("Use a nonnegative principal and interest rate.");
    return rate ? principal * rate / -Math.expm1(-length * Math.log1p(rate)) : principal / length;
  }],
  calcSimpleInterest: [3, ([principal, annual, years]) => principal * annual / 100 * years],
  calcCompoundInterest: [3, ([principal, annual, years], options) => principal *
    ((1 + annual / (100 * Number(options.periods))) ** (years * Number(options.periods)) - 1)],
  calcBMI: [2, ([weight, height]) => positive(weight) / positive(height) ** 2],
  calcMean: [null, mean],
  calcMedian: [null, (values) => {
    const list = ordered(values);
    const middle = Math.floor(list.length / 2);
    return list.length % 2 ? list[middle] : (list[middle - 1] + list[middle]) / 2;
  }],
  calcMode: [null, mode],
  calcStdDev: [null, (values) => { const center = mean(values); return Math.sqrt(mean(values.map((n) => (n - center) ** 2))); }],
  calcVariance: [null, (values) => { const center = mean(values); return mean(values.map((n) => (n - center) ** 2)); }],
  calcSum: [null, total],
  calcMin: [null, (values) => Math.min(...values)],
  calcMax: [null, (values) => Math.max(...values)],
  calcRange: [null, (values) => Math.max(...values) - Math.min(...values)],
  calcSort: [null, (values) => ordered(values).map(show).join(", ")],
  calcGCD: [2, (values) => { const [a, b] = wholeCounts(values); return gcd(a, b); }],
  calcLCM: [2, (values) => { const [a, b] = wholeCounts(values); return a && b ? Number(BigInt(a / gcd(a, b)) * BigInt(b)) : 0; }],
  calcPrime: [1, ([n]) => boundedInt(n, 0, 1_000_000_000) >= 2 && factors(n).length === 1 ? "Prime" : "Not prime"],
  calcFactorization: [1, ([n]) => factors(n).join(" × ")],
  calcFactorial: [1, ([n]) => {
    let out = 1n;
    const maximum = boundedInt(n, 0, 1000);
    for (let factor = 2; factor <= maximum; factor++) out *= BigInt(factor);
    return String(out);
  }],
  calcFibonacci: [1, ([n]) => {
    let [a, b] = [0n, 1n];
    const target = boundedInt(n, 0, 10000);
    for (let i = 0; i < target; i++) [a, b] = [b, a + b];
    return String(a);
  }],
  calcRatio: [2, ([a, b]) => ratio(a, b)],
  calcAspect: [2, ([width, height]) => ratio(width, height)],
  calcSpeed: [2, ([distance, time]) => distance / positive(time)],
  calcDistance: [2, ([speed, time]) => speed * time],
  calcTime: [2, ([distance, speed]) => distance / positive(speed)],
  calcPace: [2, ([minutes, kilometers]) => {
    const seconds = Math.round(positive(minutes) * 60 / positive(kilometers));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + " min/km";
  }],
  calcCGPA: [1, ([gpa], options) => percent(gpa * Number(options.factor))],
  calcPercentageToGPA: [1, ([value], options) => value / Number(options.factor)],
  calcAttendance: [2, (values) => {
    const [present, all] = wholeCounts(values);
    if (present > all) throw new Error("Attended classes cannot exceed total classes.");
    return percent(100 * present / all);
  }],
  calcAttendanceTarget: [3, ([present, all, target]) => {
    boundedInt(present, 0, Number.MAX_SAFE_INTEGER);
    boundedInt(all, 1, Number.MAX_SAFE_INTEGER);
    if (present > all || target <= 0 || target >= 100) throw new Error("Use a valid attendance count and a target between 0% and 100%.");
    const current = 100 * present / all;
    return current < target ? "Attend " + Math.ceil((target * all - 100 * present) / (100 - target)) + " more classes" :
      "You can miss " + Math.max(0, Math.floor(100 * present / target - all)) + " classes";
  }],
  calcWeightedGPA: [null, (values) => {
    if (values.length % 2) throw new Error("Enter grade and credit pairs.");
    let weighted = 0;
    let credits = 0;
    for (let i = 0; i < values.length; i += 2) { weighted += values[i] * positive(values[i + 1]); credits += values[i + 1]; }
    return weighted / credits;
  }],
  calcMultiply: [null, (values) => values.reduce((a, b) => a * b, 1)],
  calcSquareRoot: [1, ([n]) => Math.sqrt(n)],
  calcLogarithm: [2, ([n, base]) => Math.log(positive(n)) / Math.log(positive(base))],
  calcCelsius: [1, ([n], options) => {
    const c = options.from === "°F" ? (n - 32) * 5 / 9 : options.from === "K" ? n - 273.15 : n;
    if (c < -273.15) throw new Error("Temperature cannot be below absolute zero.");
    const result = options.to === "°F" ? c * 9 / 5 + 32 : options.to === "K" ? c + 273.15 : c;
    return show(result) + " " + options.to;
  }],
  calcFuelEconomy: [1, ([n], options) => show(235.214583 / positive(n)) + (options.direction === "to mpg" ? " mpg (US)" : " L/100 km"),
  ],
};

function expression(text: string) {
  const source = text.replace(/\s+/g, "").replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  if (source.length > 500) throw new Error("Use an expression up to 500 characters.");
  const tokens = source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[()+*/%^-]/gi) ?? [];
  if (tokens.join("") !== source) throw new Error("Use numbers, parentheses, and + − × ÷ % ^.");
  let index = 0;
  const binding: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2, "^": 4 };
  function read(min: number, depth: number): number {
    if (depth > 70) throw new Error("The expression is nested too deeply.");
    const head = tokens[index++];
    let result: number;
    if (head === "+" || head === "-") result = (head === "-" ? -1 : 1) * read(3, depth + 1);
    else if (head === "(") {
      result = read(0, depth + 1);
      if (tokens[index++] !== ")") throw new Error("Close the parentheses.");
    } else {
      result = Number(head);
      if (!Number.isFinite(result)) throw new Error("Enter a number where an operand is required.");
    }
    while (Object.hasOwn(binding, tokens[index]) && binding[tokens[index]] >= min) {
      const op = tokens[index++];
      const other = read(binding[op] + (op === "^" ? 0 : 1), depth + 1);
      result = op === "+" ? result + other : op === "-" ? result - other : op === "*" ? result * other :
        op === "/" ? result / other : op === "%" ? result % other : result ** other;
    }
    return result;
  }
  const result = read(0, 0);
  if (index !== tokens.length) throw new Error("Check operators and parentheses.");
  return show(result);
}

const day = 86_400_000;
function calendarDate(value: string) {
  const date = new Date(value + "T00:00:00.000Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Enter a valid date as YYYY-MM-DD.");
  }
  return date;
}

function dateCalculation(id: string, value: string, options: Options) {
  if (id === "dateTimeZone") {
    const stamp = value.trim();
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(stamp)) throw new Error("Use an ISO date and time with an explicit UTC offset.");
    calendarDate(stamp.slice(0, 10));
    try { return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: String(options.zone) }).format(new Date(stamp)); }
    catch { throw new Error("Enter a supported IANA time zone, for example America/New_York."); }
  }
  const [start, end, ...extra] = value.trim().split(/[\s,]+/);
  if (extra.length) throw new Error("Enter at most two dates or values.");
  const first = calendarDate(start);
  if (id === "dateWeekday") return new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" }).format(first);
  if (id === "dateAddDays") return new Date(first.getTime() + boundedInt(Number(end), -36500, 36500) * day).toISOString().slice(0, 10);
  if (id === "dateDaysUntil") return show((first.getTime() - Math.floor(Date.now() / day) * day) / day);
  const second = end ? calendarDate(end) : id === "dateAge" ? new Date() : calendarDate("");
  const difference = Math.round((second.getTime() - first.getTime()) / day);
  if (id === "dateDifference") return show(difference);
  if (id === "dateAge") {
    if (second < first) throw new Error("The date of birth must be before the comparison date.");
    const beforeBirthday = second.toISOString().slice(5, 10) < first.toISOString().slice(5, 10);
    return (second.getUTCFullYear() - first.getUTCFullYear() - Number(beforeBirthday)) + " years";
  }
  if (difference < 0) throw new Error("Enter the earlier date first.");
  let weekdayCount = Math.floor(difference / 7) * 5;
  for (let i = 1; i <= difference % 7; i++) {
    const weekday = (first.getUTCDay() + i) % 7;
    if (weekday >= 1 && weekday <= 5) weekdayCount++;
  }
  return show(weekdayCount);
}

export const run: RunTool = async (step, data) => {
  const input = requireText(data);
  const id: string = step.tool;
  if (id.startsWith("date")) return { kind: "text", text: dateCalculation(id, input, step.options) };
  if (id === "calcExpression") return { kind: "text", text: expression(input) };
  const values = parseList(input);
  if (Object.hasOwn(units, id)) {
    if (values.length !== 1) throw new Error("Enter one value to convert.");
    const from = String(step.options.from);
    const to = String(step.options.to);
    return { kind: "text", text: show(values[0] * units[id][from] / units[id][to]) + " " + to };
  }
  const found = calc[id];
  if (!found) throw new Error("Choose a calculator.");
  const [arity, calculate] = found;
  if (arity && arity !== values.length) throw new Error("Enter exactly " + arity + " numbers in the order described.");
  const result = calculate(values, step.options);
  return { kind: "text", text: typeof result === "number" ? show(result) : result };
};
