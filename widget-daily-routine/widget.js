// Daily Routine: 7 blocks by the clock on a ring of 7 segments. A solid segment is a block that is done.
const BLOCKS = [
  { id: "wake", name: "Wake, water", short: "Wake", hour: 6 },
  { id: "move", name: "Move 20 min", short: "Move", hour: 6.5 },
  { id: "study", name: "Deep study", short: "Study", hour: 7.5 },
  { id: "walk", name: "Lunch walk", short: "Walk", hour: 12.5 },
  { id: "quiz", name: "Question set", short: "Quiz", hour: 17 },
  { id: "plan", name: "Plan tomorrow", short: "Plan", hour: 21 },
  { id: "sleep", name: "Lights out", short: "Sleep", hour: 22.5 },
];
const TURN = 4;   // the day turns at 4:00, so that the last block can be ticked after midnight
// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };

const GROUND = "#0E1116", INK = "#EEF3E6", SOFT = "#EEF3E6B3", MUTED = "#EEF3E68C", LIME = "#A3E635", FAINT = { color: INK, opacity: 0.18 }, TRACK = { color: INK, opacity: 0.25 };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, main, root: base } = system({ ground: GROUND, well: "#222B38", ink: INK, gray: SOFT, accent: LIME, muted: MUTED });
const inDay = h => (h + 24 - TURN) % 24 + TURN;   // 1:00 is hour 25
const dayNum = ctx => dayOf(ctx.now - TURN * 3600000, ctx.timeZone);   // before 4:00 it is still yesterday
const doneOf = ctx => (ctx.state.day === dayNum(ctx) ? ctx.state.done.filter(id => BLOCKS.some(b => b.id === id)) : []);
const clockOf = (ctx, h) => { const m = ":" + String(Math.round(h % 1 * 60)).padStart(2, "0"); return ctx.units.hours === 12 ? (Math.floor(h) % 12 || 12) + (h % 1 ? m : "") + (h % 24 < 12 ? " AM" : " PM") : Math.floor(h) % 24 + m; };
const view = ctx => { const today = dayNum(ctx), done = doneOf(ctx), now = new Date(ctx.now), hour = inDay(now.getHours()) + now.getMinutes() / 60, next = BLOCKS.find(b => !done.includes(b.id)), log = ctx.state.log;
  return { today, done, n: done.length, next, log, due: !!next && hour >= next.hour, run: streak(d => (d === today ? (next ? undefined : true) : log[d] >= BLOCKS.length), today) }; };
// The ring: 7 arcs with a gap of 3 pt. 2 Paths: the open blocks, and the done ones over them.
const arcs = (size, lw, pick) => { const r = 0.5 - lw / (2 * size), gd = 270 / (Math.PI * (size - lw)), rad = Math.PI / 180;
  return BLOCKS.flatMap((b, i) => { if (!pick(b)) return []; const from = -90 + i * 360 / BLOCKS.length + gd, to = -90 + (i + 1) * 360 / BLOCKS.length - gd; return [["M", 0.5 + r * Math.cos(from * rad), 0.5 + r * Math.sin(from * rad)], ["A", 0.5, 0.5, r, from, to]]; }); };

widget = {
  layout: 2,
  initialState: { day: 0, done: [], log: {} }, refreshMinutes: 60,
  actions: {
    mark(ctx, a) {
      const s = ctx.state, d = dayNum(ctx), cur = doneOf(ctx);
      if (!BLOCKS.some(b => b.id === a.id) || cur.includes(a.id) === a.on) return;   // a tap on an old picture
      const others = cur.filter(id => id !== a.id);
      s.day = d; s.done = a.on ? [...others, a.id] : others;
      s.log = Object.fromEntries([...Object.entries(s.log).filter(([k]) => +k !== d && +k > d - 60), [d, s.done.length]]);
    },
  },
  timeline(ctx) { const d = new Date(ctx.now), at = h => new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() + d.getMinutes() / 60 >= h ? 1 : 0), 0, Math.round(h * 60)).getTime() + 1000; return [TURN, ...BLOCKS.map(b => b.hour)].map(h => ({ at: at(h), state: {} })).sort((a, b) => a.at - b.at); },
  lockScreen: {
    circular: ctx => Gauge({ value: view(ctx).n, max: BLOCKS.length, valueLabel: String(view(ctx).n), label: "Routine", style: "circularCapacity" }),
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" }, Text("Routine", { font: 15, weight: "semibold" }),
      Text(v.next ? v.next.short + " · " + clockOf(ctx, v.next.hour) : "All 7 done", { font: 15, lineLimit: 1 }), Progress({ value: v.n, total: BLOCKS.length })); },
    inline: ctx => Text("Routine: " + view(ctx).n + " of 7 done"),
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, { today, done, n, next, log, due, run } = view(ctx), last = done.at(-1);
    const root = { ...base, align: "leading", spacing: 0 }, gap = (min = 0) => Spacer({ minLength: min }), fixed = k => Spacer({ minLength: k, maxHeight: k });
    // small draws the ring as 2 Paths, the larger sizes as 7 arcs of a circle.
    const ring = (size, lw, mid) => { const cut = 1.5 / (Math.PI * (size - lw)), k = BLOCKS.length; return ZStack({ width: size, height: size, label: n + " of 7 blocks done" },
      f === "small" ? [Path({ d: arcs(size, lw, b => !done.includes(b.id)), stroke: TRACK, lineWidth: lw, lineCap: "butt", width: size, height: size }), n ? Path({ d: arcs(size, lw, b => done.includes(b.id)), stroke: LIME, lineWidth: lw, lineCap: "butt", width: size, height: size }) : null]
        : BLOCKS.map((b, i) => Circle({ trim: [i / k + cut, (i + 1) / k - cut], stroke: done.includes(b.id) ? LIME : TRACK, lineWidth: lw, lineCap: "butt", rotation: -90, width: size - lw, height: size - lw })), mid); };
    const num = font => VStack({ spacing: 0 }, t(n, font, "bold", { contentTransition: "numericText", accentable: true }), second("of 7", 15));
    const when = next ? (due ? "due" : clockOf(ctx, next.hour)) : "all done", days = count(run, "day") + " in a row";
    // The buttons: the next block, and beside it Undo of the last tick. When all is done, words take the main button's place.
    const undo = Button({ action: "mark", args: { id: last ?? "", on: false }, hidden: !last }, Icon("arrow-bend-up-left", { label: "Undo last tick", font: 17, color: INK, width: 40, height: 40, border: { color: FAINT, width: 1 }, clip: "circle" }));
    const act = (label, o) => HStack({ spacing: 8, ...o }, next ? main(label, "mark", { id: next.id, on: true }, { maxWidth: "infinity", ...(label === "Done" ? { icon: "check" } : {}) })
      : HStack({ height: 40, spacing: 6, maxWidth: "infinity" }, Icon("check-circle", { style: "fill", font: 17, color: LIME }), t("Done", 15, "semibold", LEFT)), undo);

    if (f === "small") return VStack(root,
      HStack({ spacing: 6, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 2, ...LEFT }, second("Routine", 15), t(n + " of 7", 17, "bold", { contentTransition: "numericText", accentable: true })), ring(48, 6)), gap(4),
      second(next ? (due ? "Due · " : "Next · ") + clockOf(ctx, next.hour) : days, 13, { ...LEFT, minScale: 0.87 }), fixed(8), act(next ? next.short : "", { margin: { horizontal: -4, bottom: -4 } }));
    if (f === "medium") return HStack({ ...root, spacing: 12 }, ring(114, 11, num(34)),
      VStack({ align: "leading", spacing: 0, ...FULL }, second("Routine · " + when, 15, LEFT), fixed(4), t(next ? next.name : days, 17, "semibold", { ...LEFT, minScale: 0.8 }), gap(8), act("Done", { margin: { trailing: -4, bottom: -4 } })));

    // large and up: the ring with what is next, then the 7 blocks as rows. A row is the control.
    const wide = f === "extraWide", h = wide ? 44 : 32, top = H - 40 - BLOCKS.length * h, d = wide ? 96 : 84;
    const row = b => { const isOn = done.includes(b.id), isNext = b === next; return Button({ action: "mark", args: { id: b.id, on: !isOn } }, HStack({ height: h, maxWidth: "infinity", spacing: 10 },
      Icon(isOn ? "check-circle" : "circle", { style: isOn ? "fill" : "regular", label: isOn ? "Done" : "Not done", font: 20, color: isOn ? LIME : isNext ? INK : SOFT }),
      t(b.name, 15, isOn ? "regular" : "semibold", { color: isOn ? MUTED : INK, ...LEFT }), t(clockOf(ctx, b.hour), 15, "regular", { color: isNext ? LIME : isOn ? MUTED : SOFT, monospacedDigit: true, fixedSize: true }))); };
    const rows = List({ id: "blocks", spacing: 0 }, BLOCKS.map(row));
    const heroRow = HStack({ spacing: 16, height: d, ...LEFT }, ring(d, 9, num(28)), VStack({ align: "leading", spacing: 0, ...LEFT }, second("Routine · " + when), fixed(4), t(next ? next.name : "All 7 done", 20, "bold"), fixed(10), second(days)));
    if (f === "large") return VStack(root, VStack({ align: "leading", spacing: 0, height: top }, heroRow, gap()), rows);
    // extraLarge and the iPad's wide size: the last 4 weeks, each day as strong as its share of blocks.
    const span = 28, past = Array.from({ length: span }, (_, i) => { const day = today - span + 1 + i; return (day === today ? n : log[day] ?? 0) / BLOCKS.length; }), full = past.filter(v => v >= 1).length;
    const history = grid => VStack({ spacing: 12, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, second("Last 4 weeks"), Spacer(), second(count(full, "full day"))),
      Dots({ data: past, columns: 7, gap: 0.3, shape: "rounded", color: LIME, empty: FAINT, today: span - 1, width: grid }));
    if (wide) return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, ...FULL }, heroRow, fixed(16), history(Math.min((W - 72) / 2, Math.floor((H - 40 - d - 46) / 4 * 7))), gap()), rows);
    return VStack(root, VStack({ align: "leading", spacing: 0, height: top }, heroRow, fixed(16), history(Math.min(W - 40, Math.floor((top - d - 58) / 4 * 7))), gap()), rows);
  },
};
