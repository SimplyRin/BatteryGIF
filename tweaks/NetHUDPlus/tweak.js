// NetHUD Plus - upload and download speed in one line at the top of the screen, which can hide with the status bar.
// Based on NetHUD of jinsb (https://github.com/34306/jinsb, tweak_sources/NetHUD/stay.js); the part "hidden with the
// status bar" is that of BatteryGIF. Source: https://github.com/SimplyRin/BatteryGIF
const VIEW = "STUIStatusBarStringView", TAG = 0x4E485550, BATTERY_GIF = 0x52434F56;      // tags of this window and of BatteryGIF's
const number = (key, least, other) => { const n = Number(pref(key)); return n >= least ? n : other; };
const text = n => (n < 1024 ? n.toFixed(0) + " B/s" : n < 1048576 ? (n / 1024).toFixed(1) + " KB/s" : (n / 1048576).toFixed(2) + " MB/s");
const app = () => cls("UIApplication").sharedApplication();

// SpringBoard has more scenes than that of its interface: the line belongs into one with the role of an application.
function scene() {
  let best = null, most = -1;
  for (const s of app().connectedScenes().allObjects()) {
    if (!s.isKindOfClass_(cls("UIWindowScene"))) continue;
    const n = (s.activationState() === 0 ? 1 : 0) + (s.session().role() === "UIWindowSceneSessionRoleApplication" ? 2 : 0);
    if (n > most) { most = n; best = s; }
  }
  return best;
}
for (const w of app().windows()) if (w.tag() === TAG) { w.setHidden_(true); w.setTag_(0); }      // of an earlier start

// ---- the line ----
const screen = cls("UIScreen").mainScreen().bounds(), clear = cls("UIColor").clearColor(), first = scene(), empty = cls("UIWindow").alloc();
const window = first ? empty.initWithWindowScene_(first) : empty.initWithFrame_(screen), page = cls("UIViewController").alloc().init(), label = cls("UILabel").alloc().init();
let colour = null, last = traffic(), at = Date.now(), wide = 0, host = -1, ticks = 0, words = "", latest = null, coloured = 0, speed = [0, 0], active = true;
let covered = false, looking = false, manager = null;
window.setTag_(TAG); window.setFrame_(screen); window.setWindowLevel_(100000000); window.setBackgroundColor_(clear); window.setUserInteractionEnabled_(false);
page.view().setBackgroundColor_(clear); page.view().setUserInteractionEnabled_(false); window.setRootViewController_(page);
label.setTextAlignment_(1); label.setTextColor_(cls("UIColor").whiteColor()); label.setNumberOfLines_(1); label.setAutoresizingMask_(1 | 4); page.view().addSubview_(label);
whenGone(window, "setHidden:", 1);

function layout(again) {                                // centred in the root view, which turns with the interface
  const room = page.view().bounds()[2];
  if (!again && room === host) return;
  if (again) { label.sizeToFit(); wide = label.bounds()[2] + 6; }
  host = room;
  label.setFrame_([(room - wide) / 2, number("topOffset", 0, 2), wide, label.bounds()[3]]);
}
function write() {
  if (covered) return;
  const now = "↑ " + text(speed[0]) + "  ↓ " + text(speed[1]), other = now !== words;
  if (other) { words = now; label.setText_(now); }
  layout(other);
}
const looks = () => { label.setFont_(cls("UIFont").systemFontOfSize_(number("fontSize", 5, 9))); layout(true); };
function paint(attributes) {
  coloured = Date.now();
  const c = attributes.valueForKey_("textColor");
  if (!c || !c.isKindOfClass_(cls("UIColor")) || colour && c.isEqual_(colour)) return;
  colour = c; label.setTextColor_(c);
}

// The colour is the one the system computes for the status bar. Style updates come in bursts: one counts for all, the last one too.
hook(VIEW, "applyStyleAttributes:", (self, orig, attributes) => {
  orig(attributes);
  if (!attributes) return;
  if (Date.now() - coloured > 200) { if (latest) latest = attributes; paint(attributes); return; }
  const waiting = latest; latest = attributes;
  if (!waiting) after(0.25, () => { const a = latest; latest = null; if (a) paint(a); });
});

// ---- hidden with the status bar ----
// The home and lock screen have one status bar, and every app on screen has one of its own, from the same pool. An app
// that hides the status bar has its own one hidden, and the other one is transparent meanwhile.
function poolManager() {
  let any = null;
  for (const s of app().connectedScenes().allObjects()) {
    if (!s.respondsToSelector_("statusBarManager") || !s.statusBarManager().respondsToSelector_("reusePool")) continue;
    if (s.respondsToSelector_("isMainDisplayWindowScene") && s.isMainDisplayWindowScene()) return s.statusBarManager();
    any = s.statusBarManager();
  }
  return any;
}
function seen(one) {
  if (!one || one.isHidden() || one.alpha() < 0.01) return false;
  const w = one.window();
  return !!w && w.tag() !== BATTERY_GIF && !w.isHidden() && w.alpha() > 0.01;      // (BatteryGIF has a transparent status bar that is always there)
}
const barShown = () => seen(manager.statusBar()) || (manager.reusePool().valueForKey_("statusBars").allObjects() || []).some(c => seen(c.statusBar()));
const follows = () => ![false, 0, "false", "0"].includes(pref("follow"));      // on without a value, too
function cover(hide) {
  if (covered === hide) return;
  covered = hide;
  if (!hide) write();
  label.setHidden_(hide);                               // not the window: that one is shown again below when iOS has hidden it
}
function look() {                                       // soon, and once for many changes; a hidden one is looked at twice, as one app takes over from another
  if (looking || !manager || !active) return;
  looking = true;
  after(0.05, () => {
    if (!follows() || barShown()) { looking = false; cover(false); return; }
    after(0.25, () => { looking = false; cover(follows() && !barShown()); });
  });
}
function guard() {
  // All of this is private: where it is not as on iOS 27 the line simply stays.
  const m = poolManager(), pool = m && m.reusePool();
  if (!pool || !m.respondsToSelector_("statusBar") || !pool.respondsToSelector_("_ivarDescription") || !String(pool.call("_ivarDescription")).includes("_statusBars (")) { log("cannot tell when the status bar is hidden"); return; }
  manager = m;
  for (const [name, n] of [["setHidden:", 1], ["setAlpha:", 1], ["didMoveToSuperview", 0]])
    hook("UIStatusBar_Base", name, (self, orig, ...args) => { const r = orig(...args.slice(0, n)); look(); return r; });
}

// ---- start ----
every(1, () => {
  if (!active) return;
  if (!(++ticks & 1)) {                                 // after the phone was locked the window can be hidden, or in a scene that is gone
    const s = window.windowScene(), lost = !s || s.activationState() === -1, hidden = window.isHidden();
    if (lost || hidden) { const other = lost ? scene() : null; if (other) window.setWindowScene_(other); window.setHidden_(false); layout(true); }
  }
  const now = traffic(), t = Date.now(), seconds = Math.max(0.5, (t - at) / 1000);
  speed = [Math.max(0, now[1] - last[1]) / seconds, Math.max(0, now[0] - last[0]) / seconds];
  last = now; at = t; write();
  if (ticks % 5 === 0) look();
});
write(); looks(); window.setHidden_(false); guard(); look();
onPrefs(() => { looks(); look(); });
onSwitch(on => {
  active = on;
  if (on) { last = traffic(); at = Date.now(); }
  window.setHidden_(!on);
  if (on) look();
});
