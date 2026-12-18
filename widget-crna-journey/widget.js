// CRNA Path: 8 milestones on a status board. A key is a milestone; a solid key is done.
const STEPS = [
  { id: "rn", name: "RN license", short: "License", meta: "BSN, NCLEX", tip: "A bachelor's degree and an active RN license." },
  { id: "icu", name: "ICU practice", short: "ICU years", meta: "1+ years", tip: "Full-time critical care, a year or more." },
  { id: "ccrn", name: "CCRN exam", short: "CCRN", meta: "Certified", tip: "Sit the critical care certification exam." },
  { id: "prereq", name: "Prereqs", short: "Prereqs", meta: "GPA, courses", tip: "Check each program's courses and GPA." },
  { id: "shadow", name: "Shadowing", short: "Shadowing", meta: "With a CRNA", tip: "Spend days with a CRNA and log the hours." },
  { id: "apply", name: "Applications", short: "Apply", meta: "Essay, refs", tip: "Essay, references, CV and transcripts." },
  { id: "interview", name: "Interviews", short: "Interview", meta: "Panel day", tip: "Clinical questions and your own story." },
  { id: "accept", name: "Acceptance", short: "Accepted", meta: "Seat secured", tip: "A seat in a nurse anesthesia program." },
];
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

const GROUND = "#0E1116", WELL = "#222B38", INK = "#E6F1F5", SOFT = "#E6F1F5B3", CYAN = "#22D3EE", FAINT = { color: INK, opacity: 0.18 };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, AGAIN = "arrow-counter-clockwise", BACK = "arrow-bend-up-left";
const { t, second, main, quiet, round, hero, pair, box, root: base } = system({ ground: GROUND, well: WELL, ink: INK, gray: SOFT, accent: CYAN, muted: "#E6F1F58C" });
const doneOf = ctx => ctx.state.done.filter(id => STEPS.some(s => s.id === id));
const nextOf = ctx => STEPS.find(s => !doneOf(ctx).includes(s.id));

widget = {
  layout: 2,
  initialState: { done: [] },
  actions: {
    toggle(ctx, a) { if (!STEPS.some(s => s.id === a.id)) return; const d = doneOf(ctx); ctx.state.done = d.includes(a.id) ? d.filter(x => x !== a.id) : [...d, a.id]; },
    next(ctx) { const s = nextOf(ctx); if (s) ctx.state.done = [...doneOf(ctx), s.id]; },   // ticks the step that is next
    undo(ctx) { ctx.state.done = doneOf(ctx).slice(0, -1); },   // takes the last tick back
    reset(ctx) { ctx.state.done = []; },
  },
  leftOut: { small: ["toggle"], medium: ["toggle"], large: ["next", "undo"], extraLarge: ["undo"] },   // a key of the board ticks and unticks its own step
  lockScreen: {
    circular: ctx => Gauge({ value: doneOf(ctx).length, max: STEPS.length, valueLabel: String(doneOf(ctx).length), label: "CRNA", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
      Text("CRNA path", { font: 15, weight: "semibold" }),
      Text(nextOf(ctx) ? "Next: " + nextOf(ctx).short : "All steps done", { font: 15, lineLimit: 1 }),
      Progress({ value: doneOf(ctx).length, total: STEPS.length })),
    inline: ctx => Text("CRNA path: " + doneOf(ctx).length + " of 8 done"),
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, done = doneOf(ctx), on = id => done.includes(id);
    const next = nextOf(ctx), after = next && STEPS.find(s => !on(s.id) && s !== next), left = STEPS.length - done.length, last = done.at(-1);
    const root = { ...base, align: "leading", spacing: 0 }, gap = (min = 0) => Spacer({ minLength: min }), fixed = n => Spacer({ minLength: n, maxHeight: n });
    const head = (font = 34) => hero("CRNA path", next ? left + " left" : "Done", font, { minScale: 0.8 });
    const marks = width => Dots({ data: STEPS.map(s => (on(s.id) ? 1 : 0)), columns: 8, gap: 0.3, shape: "rounded", color: CYAN, empty: FAINT, label: done.length + " of 8 steps done", width });

    // small: the steps left, 8 marks, and 1 key that ticks the next step. After the last tick it undoes it.
    if (f === "small") { const key = { height: 40, spacing: 6, padding: { leading: 12, trailing: 8 }, background: WELL, cornerRadius: 14, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
      return VStack(root, ZStack({ align: "topTrailing" }, HStack(LEFT, head(28)), next ? null : round(AGAIN, "Reset", "reset", {}, { frameAlign: "topTrailing" })), gap(4), marks(W - 40), fixed(8),
        next ? Button({ action: "next" }, HStack(key, Icon("circle", { font: 17, color: CYAN, label: "Not done" }), t(next.short, 15, "semibold", { minScale: 0.87, ...LEFT })))
          : Button({ action: "undo" }, HStack(key, Icon(BACK, { font: 17, color: INK }), t("Undo", 15, "semibold", LEFT)))); }

    // The buttons of the next step: Done, and beside it Undo of the last tick, each in its own place. When all is done, words stand in Done's place.
    const act = HStack({ spacing: 8 },
      next ? main("Done", "next", {}, { maxWidth: "infinity" }) : HStack({ height: 40, spacing: 6, maxWidth: "infinity" }, Icon("check-circle", { style: "fill", font: 17, color: CYAN }), t("All done", 15, "semibold", LEFT)),
      Button({ action: "undo", hidden: !last }, Icon(BACK, { label: "Undo last step", font: 17, color: INK, width: 40, height: 40, border: { color: FAINT, width: 1 }, clip: "circle" })));
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 12 },
      VStack({ align: "leading", spacing: 0, width: 128, maxHeight: "infinity" }, ZStack({ align: "topTrailing" }, HStack(LEFT, head()), next ? null : round(AGAIN, "Reset", "reset", {}, { frameAlign: "topTrailing" })), gap(), marks(128)),
      box({ spacing: 0, ...FULL, margin: { vertical: -4, trailing: -4 } }, next ? pair(next.name, next.meta) : pair("Path complete", "All 8 steps"), gap(8), act));

    // The board: 8 keys, 2 by 4. A key is the control: solid cyan when done, the next one has the cyan line.
    const key = (s, kh) => { const isOn = on(s.id); return Button({ action: "toggle", args: { id: s.id } },
      HStack({ height: kh, maxWidth: "infinity", spacing: 6, padding: { leading: 12, trailing: 10 }, background: isOn ? CYAN : WELL, cornerRadius: 14, ...(s === next ? { border: { color: CYAN, width: 1.5 } } : {}) },
        VStack({ align: "leading", spacing: 4, ...LEFT }, t(s.name, 13, "semibold", { color: isOn ? GROUND : INK }), t(s.meta, 13, "regular", { color: isOn ? "#0E1116CC" : SOFT })),
        Icon(isOn ? "check-circle" : "circle", { style: isOn ? "fill" : "regular", label: isOn ? "Done" : "Not done", font: 20, color: isOn ? GROUND : s === next ? CYAN : SOFT }))); };
    const board = (kh, o = {}) => VStack({ spacing: 8, margin: { horizontal: -4 }, ...o }, [0, 2, 4, 6].map(i => HStack({ spacing: 8 }, key(STEPS[i], kh), key(STEPS[i + 1], kh))));
    const top = showNext => HStack({ align: "top", spacing: 8, height: 61 }, head(), gap(),
      !next ? quiet("Reset", "reset", {}, { icon: AGAIN, margin: { trailing: -4 } }) : showNext ? VStack({ align: "trailing", spacing: 8 }, second("Next"), t(next.name, 15, "semibold")) : null);
    if (f === "large") return VStack(root, top(true), fixed(12), board(Math.floor((H - 133) / 4), { margin: { horizontal: -4, bottom: -4 } }));

    // extraLarge and the iPad's wide size: what the next step asks for, and what comes after it.
    const nextBox = box({ spacing: 0, padding: { horizontal: 16, vertical: 12 }, ...FULL, margin: { horizontal: -4, bottom: -4 } },
      HStack({ maxWidth: "infinity" }, second(next ? "Next up" : "Path complete"), gap(8), after ? second("Then " + after.name) : null), fixed(4),
      t(next ? next.name : "All 8 steps done", 20, "bold"), fixed(10),
      second(next ? next.tip : "Every milestone on the path is ticked.", 15, { lineLimit: 2, textAlign: "leading", height: 40, ...LEFT, frameAlign: "topLeading" }), gap(4),
      next ? main("Mark done", "next", {}, { icon: "check", maxWidth: "infinity" }) : null);
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, ...FULL }, top(false), fixed(12), nextBox),
      VStack({ spacing: 0, ...FULL }, board(Math.floor((H - 56) / 4), { margin: { horizontal: -4, vertical: -4 } })));
    return VStack(root, top(false), fixed(12), board(56), fixed(16), nextBox);
  },
};
