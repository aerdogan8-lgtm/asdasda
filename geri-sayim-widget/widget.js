// Yılbaşına geri sayım: her yıl bir sonraki 1 Ocak'a kalan gün.
const LOC = "tr-TR";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const nextOccurrence = (month, n, now, zone) => { const today = dayOf(now, zone), year = partsOf(today).year; for (let y = year; y <= year + 8; y++) { const day = dayAt(y, +month, +n); if (day >= today && partsOf(day).n === +n) return day; } return undefined; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GOLD = "#F5C542", PINK = "#FF6B95", TRACK = { color: "#FFFFFF", opacity: 0.16 };
const S = system({ ground: P("#14245C", "#0B1638"), well: P("#1E3275", "#15224D"), ink: "#FFFFFF", gray: "#FFFFFFB8", muted: "#FFFFFF9E", accent: GOLD });
const { t, second, hero } = S;

// Hedef, yılın başı, kalan gün ve yılın geride kalan payı
const facts = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), target = nextOccurrence(1, 1, ctx.now, ctx.timeZone), n = target - today;
  const year = n === 0 ? partsOf(target).year - 1 : partsOf(target).year - 1, start = dayAt(year, 1, 1), end = dayAt(year + 1, 1, 1);
  const passed = n === 0 ? end - start : today - start;
  return { today, target, n, year, start, end, passed, share: passed / (end - start) };
};

const ring = (d, share, lw) => ZStack({ width: d, height: d, label: "Yılın yüzde " + Math.floor(share * 100) + " kadarı geride" },
  Circle({ stroke: TRACK, lineWidth: lw, padding: lw / 2 }),
  Circle({ trim: [0, Math.max(share, 0.01)], stroke: GOLD, lineWidth: lw, lineCap: "round", rotation: -90, padding: lw / 2 }),
  Icon("confetti", { font: d < 60 ? 17 : Math.round(d * 0.36), style: "duotone", color: GOLD, fill: PINK }));

// Kalan süre: son günde canlı sayaç, yılbaşında kutlama
const heroOf = (ctx, F, font, small) => {
  if (F.n === 0) return hero("Yılbaşı", "Mutlu yıllar!", small ? 20 : 28, { minScale: 0.8 });
  if (F.n === 1) { const midnight = new Date(...[partsOf(F.target).year, 0, 1]).getTime();
    return VStack({ align: "leading", spacing: 2 }, t("Yılbaşına", 15, "regular", { color: S.gray }),
      Text({ timerInterval: [Math.min(ctx.now, midnight - 1000), midnight], countsDown: true }, { font: small ? 28 : font, weight: "bold", monospacedDigit: true, color: S.ink, lineLimit: 1, minScale: 0.7, accentable: true })); }
  return hero("Yılbaşına", F.n + " gün", font, { minScale: 0.7 });
};
const dateLine = (F, font = 15) => second(F.n === 0 ? partsOf(F.target).year + "'e hoş geldin" : sayDay(F.target, LOC, { day: "numeric", month: "long", year: "numeric", weekday: "long" }), font, { minScale: 0.85 });

// Yılın 365 günü: her satır bir ay, her nokta bir gün
const yearDots = (F, w) => {
  const data = [], todayAt = { i: -1 };
  for (let m = 1; m <= 12; m++) { const len = daysInMonth(F.year, m);
    for (let d = 1; d <= 31; d++) { if (d > len) { data.push(null); continue; } const day = dayAt(F.year, m, d);
      if (day === F.today) todayAt.i = data.length; data.push(day < F.today || F.n === 0 ? 1 : 0); } }
  return Dots({ data, columns: 31, gap: 0.3, color: GOLD, empty: TRACK, today: todayAt.i >= 0 ? todayAt.i : undefined, width: w, height: w / 31 * 12, label: F.year + " yılı, " + F.passed + " gün geride" });
};
const yearHead = F => HStack({ spacing: 8 }, t(String(F.year), 15, "semibold", LEFT), second(F.n === 0 ? "Tamamlandı" : F.passed + " gün geride", 15, { fixedSize: true }));

// Son ay: aralığın takvimi, son gece pembe
const monthBlock = (F, w) => {
  const y = partsOf(F.target).year - 1, first = dayAt(y, 12, 1), lead = weekOf(first, 1)[0], cells = Math.ceil((first + 31 - lead) / 7) * 7, data = [];
  let ti;
  for (let i = 0; i < cells; i++) { const day = lead + i; if (day < first || day > first + 30) { data.push(null); continue; }
    if (day === F.today) ti = i; data.push(day < F.today || F.n === 0 ? 1 : 0); }
  const cell = w / 7;
  return VStack({ align: "leading", spacing: 8 },
    HStack({ spacing: 8 }, t("Aralık " + y, 15, "semibold", LEFT), second(F.n === 0 ? "Bitti" : "Yılbaşı gecesi " + sayDay(first + 30, LOC, { weekday: "long" }), 15, { fixedSize: true })),
    HStack({ spacing: 0, width: w }, weekdayLabels(LOC, 1, "narrow").map(s => Text(s, { font: 13, color: S.muted, width: cell, textAlign: "center", lineLimit: 1 }))),
    Dots({ data, columns: 7, gap: 0.3, shape: "circle", color: GOLD, empty: TRACK, today: ti, width: w, height: cell * cells / 7, label: "Aralık takvimi" }));
};

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const F = facts(ctx); return F.n <= 1; },
  render(ctx) {
    const f = ctx.family, F = facts(ctx), root = { ...S.root, align: "leading", spacing: 0 }, gap = min => Spacer({ minLength: min });
    if (f === "small") return VStack(root, HStack({ spacing: 0 }, ring(52, F.share, 7), gap(0)), gap(8), heroOf(ctx, F, 34, true));
    if (f === "medium") return HStack({ ...root, align: "center", spacing: 16 },
      VStack({ align: "leading", spacing: 6, ...LEFT }, heroOf(ctx, F, 34), dateLine(F)),
      ring(ctx.height - 40, F.share, 11));
    const top = HStack({ align: "center", spacing: 16 }, VStack({ align: "leading", spacing: 6, ...LEFT }, heroOf(ctx, F, 48), dateLine(F)), ring(f === "large" ? 128 : 140, F.share, 14));
    const w = ctx.width - 40, year = VStack({ align: "leading", spacing: 8 }, yearHead(F), yearDots(F, w));
    if (f === "large") return VStack(root, top, gap(16), year);
    return VStack(root, top, gap(16), year, gap(16), monthBlock(F, 196));
  },
};
