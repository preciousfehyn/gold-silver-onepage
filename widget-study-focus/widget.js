// Study Focus: today's topic, a focus timer, and 4 blocks for today's sessions. A solid block is a session that ran to its end.
const GOAL = 4;
const TOPICS = ["Review week", "Cardiac", "Respiratory", "Pharmacology", "Hemodynamics", "Neuro, renal", "Practice exam"];   // Sunday to Saturday
const LENGTHS = [{ id: "focus", name: "Focus", min: 25 }, { id: "deep", name: "Deep work", min: 50 }, { id: "quick", name: "Review", min: 10 }];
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));

const GROUND = "#0E1116", WELL = "#222B38", INK = "#EEEAF7", SOFT = "#EEEAF7B3", VIOLET = "#A78BFA", FAINT = { color: INK, opacity: 0.18 }, TRACK = { color: INK, opacity: 0.25 };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, REST = 300000;   // "Done" shows for 5 minutes
const { t, second, box, root } = system({ ground: GROUND, well: WELL, ink: INK, gray: SOFT, accent: VIOLET, muted: "#EEEAF78C" });
// A session counts when its time is over. The log gets it at the next tap; until then the count adds it.
const countOf = (ctx, day) => { const s = ctx.state; return (s.log[day] ?? 0) + (s.end > 0 && s.end <= ctx.now && dayOf(s.end, ctx.timeZone) === day ? 1 : 0); };
const settle = ctx => { const s = ctx.state; if (!(s.end > 0 && s.end <= ctx.now)) return; const d = dayOf(s.end, ctx.timeZone);
  s.log = Object.fromEntries([...Object.entries(s.log).filter(([k]) => +k !== d && +k > d - 60), [d, (s.log[d] ?? 0) + 1]]); s.end = 0; };
const view = ctx => { const s = ctx.state, today = dayOf(ctx.now, ctx.timeZone), on = s.end > ctx.now; return { today, on, ready: s.end > 0 && !on && ctx.now < s.end + REST, n: countOf(ctx, today), topic: TOPICS[partsOf(today).weekday], len: LENGTHS.find(l => l.id === s.len) ?? LENGTHS[0] }; };
const sayCount = n => (n > GOAL ? count(n, "session") : n + " of " + GOAL);

widget = {
  layout: 2,
  initialState: { len: "focus", end: 0, log: {} }, refreshMinutes: 720,
  actions: {
    pick(ctx, a) { settle(ctx); if (LENGTHS.some(l => l.id === a.id)) ctx.state.len = a.id; },   // for the next session: one that runs keeps its time
    start(ctx) { settle(ctx); ctx.state.end = ctx.now + view(ctx).len.min * 60000; },
    stop(ctx) { settle(ctx); ctx.state.end = 0; },   // a session that is stopped does not count
  },
  timeline(ctx) { const e = ctx.state.end; return [...midnights(ctx.now).map(m => m.at), e, e + REST].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: {} })); },
  relevantNow(ctx) { return ctx.state.end + REST > ctx.now; },
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(view(ctx).n, GOAL), max: GOAL, valueLabel: String(view(ctx).n), label: "Study", style: "circularCapacity" }),
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" }, Text(v.topic, { font: 15, weight: "semibold", lineLimit: 1 }),
      v.on ? Text({ timerInterval: [ctx.now, ctx.state.end], countsDown: true, font: 15, lineLimit: 1 }) : Text(sayCount(v.n) + (v.n > GOAL ? "" : " sessions"), { font: 15, lineLimit: 1 }), Progress({ value: Math.min(v.n, GOAL), total: GOAL })); },
    inline: ctx => (view(ctx).on ? HStack(Text("Focus"), Text({ date: ctx.state.end, style: "timer" })) : Text("Study: " + view(ctx).n + " of 4 today")),
  },
  control: ctx => (view(ctx).on ? { title: "Stop focus", value: "Until " + formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", timeZone: ctx.timeZone }).format(new Date(ctx.state.end)), icon: "stop", action: "stop" }
    : { title: "Start focus", value: view(ctx).n + " of 4 today", icon: "play", action: "start" }),
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, H = ctx.height, s = ctx.state, { today, on, ready, n, topic, len } = view(ctx), xl = f === "extraLarge", wide = f === "extraWide";
    const card = { ...root, spacing: 0, align: "leading" }, gap = (min = 0) => Spacer({ minLength: min }), fixed = k => Spacer({ minLength: k, maxHeight: k }), out = { horizontal: -4, bottom: -4 };
    const face = { font: 34, weight: "bold", color: INK, lineLimit: 1, height: 41, maxWidth: "infinity", frameAlign: "leading" };
    const time = on ? Text({ timerInterval: [ctx.now, s.end], countsDown: true, monospacedDigit: true, ...face }) : Text(ready ? "Done" : len.min + ":00", { ...face, accentable: true });
    const hero = label => VStack({ align: "leading", spacing: 2, ...LEFT }, second(label, 15, LEFT), time);
    // The 4 blocks of today: solid for a session that is done, half for the one that runs.
    const block = (i, h) => RoundedRectangle({ radius: 4, fill: i < n ? VIOLET : i === n && on ? { color: VIOLET, opacity: 0.5 } : TRACK, height: h, maxWidth: "infinity" });
    const blocks = h => ZStack({ label: n + " of 4 sessions today", maxWidth: "infinity" }, HStack({ spacing: 6, maxWidth: "infinity" }, Array.from({ length: GOAL }, (_, i) => block(i, h))));
    const grid = Dots({ data: Array.from({ length: GOAL }, (_, i) => (i < n ? 1 : i === n && on ? 0.5 : 0)), columns: 2, gap: 0.15, shape: "rounded", color: VIOLET, empty: TRACK, width: 72, label: n + " of 4 sessions today" });   // medium: the 4 blocks, 2 by 2
    const go = o => Button({ action: on ? "stop" : "start" }, HStack({ spacing: 6, height: 40, background: INK, clip: "capsule", ...o },
      Icon(on ? "stop" : "play", { label: on ? "Stop" : "Start", font: 17, weight: "semibold", color: GROUND }), f === "small" ? null : t(on ? "Stop" : "Start", 15, "semibold", { color: GROUND, padding: { trailing: 4 } })));
    const swap = Button({ action: "pick", args: { id: LENGTHS[(LENGTHS.indexOf(len) + 1) % LENGTHS.length].id }, hidden: on },
      Icon("arrows-clockwise", { label: "Next length", font: 17, color: INK, width: 40, height: 40, border: { color: FAINT, width: 1 }, clip: "circle" }));
    const both = HStack({ spacing: 8, margin: out }, go({ maxWidth: "infinity" }), swap);
    if (f === "small") return VStack(card, hero(topic), gap(4), blocks(12), fixed(8), both);
    if (f === "medium") return HStack({ ...card, spacing: 16 }, VStack({ align: "leading", spacing: 0, ...FULL }, hero(topic), gap(8), both),
      VStack({ align: "leading", spacing: 0, width: 80, maxHeight: "infinity" }, second("Today"), fixed(2), t(n > GOAL ? n + " done" : n + " of " + GOAL, 17, "semibold", { contentTransition: "numericText" }), gap(8), grid));

    // The week from Monday: a bar for each day's sessions. A day with none is a dot on the base line.
    const days = weekOf(today, 1), letters = weekdayLabels(ctx.locale, 1), counts = days.map(d => (d > today ? 0 : countOf(ctx, d))), most = Math.max(GOAL, ...counts);
    const total = counts.reduce((a, b) => a + b, 0);
    const week = (h, bw) => ZStack({ label: count(total, "session") + " this week", maxWidth: "infinity" }, HStack({ spacing: 6, maxWidth: "infinity" }, days.map((d, i) => VStack({ spacing: 4, maxWidth: "infinity" },
      ZStack({ align: "bottom", height: h, maxWidth: "infinity" }, Capsule({ fill: counts[i] > 0 || d === today ? VIOLET : TRACK, width: bw, height: Math.max(bw, counts[i] / most * h) })),
      t(letters[i], 13, d === today ? "semibold" : "regular", { color: d === today ? INK : SOFT })))));

    const head = HStack({ align: "top", spacing: 8, height: 61 }, hero(sayDay(today, ctx.locale, { weekday: "short" }) + " · " + topic),
      VStack({ align: "trailing", spacing: 2 }, second("Today"), t(sayCount(n), 20, "bold", { contentTransition: "numericText", fixedSize: true })));
    const tile = l => { const sel = l.id === len.id; return Button({ action: "pick", args: { id: l.id }, label: sel ? "Selected" : "" },
      box({ height: 60, spacing: 4, maxWidth: "infinity", ...(sel ? { border: { color: VIOLET, width: 2 } } : {}) }, t(l.name, 13, "semibold"), second(l.min + " min", 13))); };
    const keys = VStack({ spacing: 8, margin: out }, HStack({ spacing: 8 }, LENGTHS.map(tile)), go({ maxWidth: "infinity", height: 44 }));
    const bars = VStack({ spacing: 8, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, second("This week"), Spacer(), second(count(total, "session"))), week(36, 10));
    if (f === "large") return VStack(card, head, fixed(12), blocks(14), gap(12), bars, gap(12), keys);

    // extraLarge and the iPad's wide size: the plan of the week, a topic for each day.
    const rh = wide ? 41 : 36, plan = List({ id: "plan", spacing: 0 }, days.map((d, i) => { const now = d === today; return HStack({ height: rh, maxWidth: "infinity", spacing: 0 },
      t(sayDay(d, ctx.locale, { weekday: "short" }), 15, now ? "semibold" : "regular", { color: now ? VIOLET : SOFT, width: 52, frameAlign: "leading" }),
      t(TOPICS[partsOf(d).weekday], 15, now ? "semibold" : "regular", { color: now ? INK : SOFT, ...LEFT }),
      t(counts[i], 15, "semibold", { color: now ? INK : SOFT, monospacedDigit: true, hidden: wide || d > today })); }));
    const title = HStack({ height: 26, maxWidth: "infinity" }, t("This week", 15, "semibold"), Spacer(), wide ? null : second("Sessions"));
    if (wide) return HStack({ ...card, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, ...FULL }, head, fixed(12), blocks(14), gap(12), bars, gap(12), keys), VStack({ align: "leading", spacing: 0, ...FULL }, title, plan));
    return VStack(card, VStack({ align: "leading", spacing: 0, height: H - 40 - 7 * rh }, head, fixed(12), blocks(14), gap(12), keys, gap(12), title), plan);
  },
};
