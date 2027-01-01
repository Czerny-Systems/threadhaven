/**
 * Purpose: Threadhaven studio app — dashboard, virtual mannequin,
 * clients and measurements, patterns and grading, inventory, orders,
 * appointments, pricing, notifications, settings. All figures computed
 * by lib/engine; state persists locally; demo data is labelled.
 */
import { useEffect, useMemo, useState } from "react";
import Mannequin from "./components/Mannequin";
import ScissorsCut from "./components/ScissorsCut";
import {
  MEASUREMENT_RANGES, PLANS, REGIONAL_TIERS, MOOD_FACE, appointmentConflicts,
  dartIntake, economicOrderQty, fabricYardage, fitWarnings, garmentMeasures,
  gradedRun, iconMood, inventoryValue, minutesToTime, money, nextOrderStatus,
  orderProgress, pickNudge, projectCosting, quotaCheck, recommendSize,
  regionalPrice, reorderPoint, validateMeasurements,
  type FitPreference, type GarmentType, type Measurements,
} from "./lib/engine";
import {
  DEFAULT_MEASUREMENTS, SEED_APPOINTMENTS, SEED_CLIENTS, SEED_FABRICS,
  SEED_ORDERS, SEED_PATTERNS, type Client, type Fabric, type Order,
} from "./lib/data";

type View = "home" | "mannequin" | "clients" | "patterns" | "inventory"
  | "orders" | "appointments" | "pricing" | "notifications" | "settings";
const VIEWS: { id: View; label: string; icon: string }[] = [
  { id: "home", label: "Studio", icon: "⌂" }, { id: "mannequin", label: "Mannequin", icon: "♟" },
  { id: "clients", label: "Clients", icon: "☺" }, { id: "patterns", label: "Patterns", icon: "✂" },
  { id: "inventory", label: "Inventory", icon: "▦" }, { id: "orders", label: "Orders", icon: "✎" },
  { id: "appointments", label: "Fittings", icon: "◷" }, { id: "pricing", label: "Pricing", icon: "$" },
  { id: "notifications", label: "Nudges", icon: "♪" }, { id: "settings", label: "Settings", icon: "⚙" },
];
const GARMENTS: GarmentType[] = ["gown", "dress", "jacket", "suit", "skirt", "blouse"];
const FITS: FitPreference[] = ["close", "tailored", "relaxed", "oversized"];

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(`threadhaven:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(`threadhaven:${key}`, JSON.stringify(value)); } catch { /* private mode */ }
}

export default function App() {
  const params = new URLSearchParams(location.search);
  const [view, setView] = useState<View>((params.get("view") as View) || "home");
  const [clients, setClients] = useState<Client[]>(() => load("clients", SEED_CLIENTS));
  const [fabrics, setFabrics] = useState<Fabric[]>(() => load("fabrics", SEED_FABRICS));
  const [orders, setOrders] = useState<Order[]>(() => load("orders", SEED_ORDERS));
  const [appointments, setAppointments] = useState(() => load("appointments", SEED_APPOINTMENTS));
  const [measurements, setMeasurements] = useState<Measurements>(() => load("measurements", DEFAULT_MEASUREMENTS));
  const [garment, setGarment] = useState<GarmentType>("gown");
  const [fit, setFit] = useState<FitPreference>("tailored");
  const [fabricId, setFabricId] = useState("f1");
  const [toast, setToast] = useState("");
  const [planId, setPlanId] = useState("pro");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("yearly");
  const [country, setCountry] = useState("US");
  const [daysInactive, setDaysInactive] = useState(0);
  const [newClient, setNewClient] = useState("");
  const [search, setSearch] = useState("");
  const [laborMinutes, setLaborMinutes] = useState(720);
  const [laborRate, setLaborRate] = useState(45);
  const [rush, setRush] = useState(false);
  const [apptClient, setApptClient] = useState("");
  const [apptTime, setApptTime] = useState(960);

  useEffect(() => { save("clients", clients); }, [clients]);
  useEffect(() => { save("fabrics", fabrics); }, [fabrics]);
  useEffect(() => { save("orders", orders); }, [orders]);
  useEffect(() => { save("appointments", appointments); }, [appointments]);
  useEffect(() => { save("measurements", measurements); }, [measurements]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3400); return () => clearTimeout(t); }, [toast]);

  const fabric = fabrics.find((f) => f.id === fabricId) ?? fabrics[0];
  const size = useMemo(() => recommendSize(measurements, garment), [measurements, garment]);
  const warnings = useMemo(() => fitWarnings(measurements, garment, fit, fabric?.stretchPct ?? 0),
    [measurements, garment, fit, fabric]);
  const yardage = useMemo(() => fabricYardage({ garment, measurements,
    fabricWidthIn: fabric?.widthIn || 45, shrinkagePct: 2, lining: garment === "gown" || garment === "jacket" }),
    [garment, measurements, fabric]);
  const costing = useMemo(() => projectCosting({ fabricYards: yardage.buyYards,
    fabricPricePerYard: fabric?.unitCost ?? 20, notionsCost: 38, laborMinutes,
    laborRatePerHour: laborRate, overheadPct: 15, marginPct: 25, rush }),
    [yardage, fabric, laborMinutes, laborRate, rush]);
  const plan = PLANS.find((p) => p.id === planId) ?? PLANS[1];
  const mood = iconMood(daysInactive, orders.filter((o) => o.status === "delivered").length);
  const revenue = orders.reduce((s, o) => s + o.price, 0);
  const lowStock = fabrics.filter((f) => f.qty <= f.reorderAt);
  const issues = validateMeasurements(measurements);
  const darts = dartIntake(measurements);
  const gMeasures = garmentMeasures(measurements, garment, fit);

  const setMeasure = (key: keyof Measurements, value: number) =>
    setMeasurements((m) => ({ ...m, [key]: value }));

  const measurementSliders = (
    <div>
      {(Object.keys(MEASUREMENT_RANGES) as (keyof Measurements)[]).map((key) => {
        const [lo, hi] = MEASUREMENT_RANGES[key];
        return (
          <div className="slider-row" key={key}>
            <label htmlFor={`m-${key}`} style={{ margin: 0, textTransform: "capitalize" }}>
              {key.replace(/([A-Z])/g, " $1")}
            </label>
            <input id={`m-${key}`} type="range" min={lo} max={hi} step={0.25}
              value={measurements[key]} onChange={(e) => setMeasure(key, Number(e.target.value))} />
            <span>{measurements[key].toFixed(2).replace(/\.?0+$/, "")}″</span>
          </div>
        );
      })}
      {issues.map((i) => <p key={i} className="small" role="alert">⚠ {i}</p>)}
    </div>
  );

  const mannequinPanel = (
    <div className="card">
      <div className="spread"><h2>Virtual mannequin</h2>
        <span className="pill">Size {size.size}{size.betweenSizes ? " · between sizes" : ""}</span></div>
      <Mannequin measurements={measurements} garment={garment} fit={fit}
        fabricColor={fabric?.color ?? "#7b2d5b"} />
      <div className="row" role="group" aria-label="Garment">
        {GARMENTS.map((g) => <button key={g} className={`btn btn-chip ${garment === g ? "active" : ""}`}
          onClick={() => setGarment(g)} style={{ textTransform: "capitalize" }}>{g}</button>)}
      </div>
      <div className="row" role="group" aria-label="Fit" style={{ marginTop: 10 }}>
        {FITS.map((f) => <button key={f} className={`btn btn-chip ${fit === f ? "active" : ""}`}
          onClick={() => setFit(f)} style={{ textTransform: "capitalize" }}>{f}</button>)}
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="fabric">Fabric</label>
        <select id="fabric" value={fabricId} onChange={(e) => setFabricId(e.target.value)}>
          {fabrics.filter((f) => f.widthIn > 0).map((f) =>
            <option key={f.id} value={f.id}>{f.name} · {f.qty} {f.unit} · {f.widthIn}″ wide</option>)}
        </select>
      </div>
    </div>
  );

  const fitPanel = (
    <div className="card">
      <h2>Fit analysis</h2>
      <p className="muted small">Garment measures with {fit} ease: bust {gMeasures.bust.toFixed(2)}″ ·
        waist {gMeasures.waist.toFixed(2)}″ · hip {gMeasures.hip.toFixed(2)}″.
        Dart intake: front {darts.frontDart}″, back {darts.backDart}″, side seam {darts.sideSeam}″.</p>
      {warnings.map((w) => (
        <p key={w.zone}><span className={`pill ${w.level === "ok" ? "" : "warn"}`}>{w.level}</span>{" "}
          <span className="small">{w.message}</span></p>
      ))}
      <h3>Fabric</h3>
      <p className="small muted">Buy <strong>{yardage.buyYards} yd</strong> ({yardage.meters} m) of {fabric?.name}
        {yardage.liningYards ? ` plus ${yardage.liningYards} yd lining` : ""}.
        In stock: {fabric?.qty} {fabric?.unit}.</p>
      {fabric && fabric.qty < yardage.buyYards &&
        <p role="alert" className="small">⚠ Not enough {fabric.name} in stock for this garment.</p>}
      <h3>Project costing</h3>
      <div className="grid grid-2">
        <div className="field"><label htmlFor="labor">Labor minutes</label>
          <input id="labor" type="number" value={laborMinutes} min={0}
            onChange={(e) => setLaborMinutes(Number(e.target.value))} /></div>
        <div className="field"><label htmlFor="rate">Labor rate $/hour</label>
          <input id="rate" type="number" value={laborRate} min={0}
            onChange={(e) => setLaborRate(Number(e.target.value))} /></div>
      </div>
      <label className="row small"><input type="checkbox" style={{ width: "auto" }}
        checked={rush} onChange={(e) => setRush(e.target.checked)} /> Rush order (+35%)</label>
      <table><tbody>
        <tr><td>Materials</td><td>{money(costing.materials)}</td></tr>
        <tr><td>Labor</td><td>{money(costing.labor)}</td></tr>
        <tr><td>Overhead 15%</td><td>{money(costing.overhead)}</td></tr>
        {rush && <tr><td>Rush fee</td><td>{money(costing.rushFee)}</td></tr>}
        <tr><td><strong>Price (25% margin)</strong></td><td><strong>{money(costing.price)}</strong></td></tr>
        <tr><td>Deposit 50%</td><td>{money(costing.deposit)}</td></tr>
        <tr><td>Balance on delivery</td><td>{money(costing.balance)}</td></tr>
      </tbody></table>
      <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => {
        const id = `TH-${1046 + orders.length}`;
        setOrders((o) => [{ id, client: clients[0]?.name ?? "Walk-in",
          garment: `${fabric?.name ?? ""} ${garment}`, status: "consult",
          price: costing.price, deposit: costing.deposit, due: "2027-02-14" }, ...o]);
        setToast(`Order ${id} created at ${money(costing.price)}. The mannequin approves.`);
        setView("orders");
      }}>Create order from this fitting</button>
    </div>
  );

  return (
    <div className="shell">
      {/* Scissors cut the page open on load and every navigation. */}
      <ScissorsCut cutKey={view} />
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden>T</span>
          <span>Threadhaven</span>
          <span className="mood-face" style={{ fontSize: "1.1rem" }} title={`Icon mood: ${mood}`}>{MOOD_FACE[mood]}</span>
        </div>
        <nav className="nav" aria-label="Studio">
          {VIEWS.map((v) => <button key={v.id} className={`btn btn-chip ${view === v.id ? "active" : ""}`}
            onClick={() => setView(v.id)}>{v.label}</button>)}
        </nav>
      </header>

      {view === "home" && <>
        <section className="card hero">
          <p className="eyebrow">Czerny Systems · Enterprise Systems</p>
          <h1>The sewing studio that fits before it cuts.</h1>
          <p>Threadhaven morphs a virtual mannequin to your client's real measurements,
            grades the pattern, checks the ease, costs the garment, and runs the order
            book. Demo data is labelled; every figure is computed, nothing is faked.</p>
          <div className="row">
            <button className="btn btn-primary" onClick={() => setView("mannequin")}>Open the mannequin</button>
            <button className="btn" onClick={() => setView("pricing")}>See pricing</button>
          </div>
        </section>
        <div className="grid grid-4">
          <div className="card"><p className="kpi-label">Open orders</p>
            <p className="kpi">{orders.filter((o) => o.status !== "delivered").length}</p></div>
          <div className="card"><p className="kpi-label">Order book value</p><p className="kpi">{money(revenue)}</p></div>
          <div className="card"><p className="kpi-label">Clients</p><p className="kpi">{clients.length}</p></div>
          <div className="card"><p className="kpi-label">Low stock alerts</p><p className="kpi">{lowStock.length}</p></div>
        </div>
        <div className="grid grid-2" style={{ marginTop: 18 }}>{mannequinPanel}{fitPanel}</div>
      </>}

      {view === "mannequin" && <>
        <div className="grid grid-2">
          {mannequinPanel}
          <div className="card"><h2>Measurements</h2>
            <p className="muted small">Drag a slider and watch the body, the garment, and the
              fit warnings move together. Load a client profile to start from real numbers.</p>
            <div className="field"><label htmlFor="profile">Client profile</label>
              <select id="profile" defaultValue="" onChange={(e) => {
                const c = clients.find((x) => x.id === e.target.value);
                if (c) { setMeasurements(c.measurements); setToast(`Loaded ${c.name}'s measurements.`); }
              }}>
                <option value="">Choose a client…</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></div>
            {measurementSliders}
          </div>
        </div>
        <div style={{ marginTop: 18 }}>{fitPanel}</div>
      </>}

      {view === "clients" && <div className="card">
        <div className="spread"><h2>Clients &amp; measurement profiles</h2>
          <span className="pill">{clients.length} clients</span></div>
        <div className="field"><label htmlFor="search">Search clients</label>
          <input id="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or note…" /></div>
        <table><thead><tr><th>Client</th><th>Phone</th><th>Bust / Waist / Hip</th><th>Size</th><th></th></tr></thead>
          <tbody>{clients.filter((c) => (c.name + c.notes).toLowerCase().includes(search.toLowerCase()))
            .map((c) => <tr key={c.id}><td><strong>{c.name}</strong><br />
              <span className="muted small">{c.notes}</span></td><td>{c.phone}</td>
              <td>{c.measurements.bust}″ / {c.measurements.waist}″ / {c.measurements.hip}″</td>
              <td>{recommendSize(c.measurements).size}</td>
              <td><button className="btn btn-chip" onClick={() => {
                setMeasurements(c.measurements); setView("mannequin");
                setToast(`${c.name} is on the mannequin.`); }}>Fit</button></td></tr>)}
          </tbody></table>
        <div className="row" style={{ marginTop: 16 }}>
          <input aria-label="New client name" value={newClient} placeholder="New client name"
            onChange={(e) => setNewClient(e.target.value)} style={{ maxWidth: 280 }} />
          <button className="btn btn-primary" onClick={() => {
            if (!newClient.trim()) { setToast("Give the client a name first."); return; }
            setClients((c) => [...c, { id: `c${Date.now()}`, name: newClient.trim(),
              phone: "", notes: "New profile — take measurements.", measurements: { ...measurements } }]);
            setNewClient(""); setToast("Client added with the current mannequin measurements.");
          }}>Add client</button>
        </div>
      </div>}

      {view === "patterns" && <>
        <div className="grid grid-3">
          {SEED_PATTERNS.map((p) => <div className="card" key={p.id}>
            <h3>{p.name}</h3>
            <p className="muted small">{p.pieces} pieces · base size {p.baseSize} · {p.difficulty}</p>
            <button className="btn btn-chip" onClick={() => {
              setGarment(p.garment as GarmentType); setView("mannequin"); }}>Preview on mannequin</button>
          </div>)}
        </div>
        <div className="card" style={{ marginTop: 18 }}>
          <h2>Graded run from current measurements</h2>
          <p className="muted small">Grade rules: bust/waist/hip ±1″ per size, shoulder ±¼″,
            neck ±⅛″, thigh ±½″. Base size {size.size}.</p>
          <div style={{ overflowX: "auto" }}><table>
            <thead><tr><th>Size</th><th>Bust</th><th>Waist</th><th>Hip</th><th>Shoulder</th><th>Thigh</th></tr></thead>
            <tbody>{gradedRun(measurements, size.size).map((r) => (
              <tr key={r.size} style={r.size === size.size ? { color: "var(--rose)" } : undefined}>
                <td><strong>{r.size}</strong></td><td>{r.measurements.bust.toFixed(1)}″</td>
                <td>{r.measurements.waist.toFixed(1)}″</td><td>{r.measurements.hip.toFixed(1)}″</td>
                <td>{r.measurements.shoulder.toFixed(2)}″</td><td>{r.measurements.thigh.toFixed(1)}″</td></tr>))}
            </tbody></table></div>
        </div>
      </>}

      {view === "inventory" && <div className="card">
        <div className="spread"><h2>Fabric &amp; notions inventory</h2>
          <span className="pill">Value {money(inventoryValue(fabrics))}</span></div>
        <table><thead><tr><th></th><th>Item</th><th>Stock</th><th>Unit cost</th><th>Reorder at</th><th>EOQ</th><th></th></tr></thead>
          <tbody>{fabrics.map((f) => <tr key={f.id}>
            <td><span className="swatch" style={{ background: f.color, display: "inline-block" }} /></td>
            <td><strong>{f.name}</strong>{f.widthIn ? <span className="muted small"> · {f.widthIn}″ wide · {f.stretchPct}% stretch</span> : null}</td>
            <td>{f.qty} {f.unit} {f.qty <= f.reorderAt && <span className="pill warn">low</span>}</td>
            <td>{money(f.unitCost)}</td><td>{f.reorderAt} {f.unit}</td>
            <td>{economicOrderQty(120, 18, Math.max(0.5, f.unitCost * 0.2))}</td>
            <td><button className="btn btn-chip" onClick={() => {
              setFabrics((list) => list.map((x) => x.id === f.id ? { ...x, qty: x.qty + 5 } : x));
              setToast(`Restocked ${f.name} by 5 ${f.unit}.`); }}>+5</button></td></tr>)}
          </tbody></table>
        <p className="muted small">Reorder point example: at 0.8 yd/day with 7-day lead time,
          reorder at {reorderPoint(0.8, 7)} yd. EOQ balances ordering cost against holding cost.</p>
      </div>}

      {view === "orders" && <div className="card">
        <div className="spread"><h2>Client orders</h2><span className="pill">{money(revenue)} book</span></div>
        {orders.map((o) => <div key={o.id} style={{ padding: "14px 0", borderBottom: "1px solid rgba(232,180,160,.14)" }}>
          <div className="spread"><span><strong>{o.id}</strong> · {o.garment}<br />
            <span className="muted small">{o.client} · due {o.due} · deposit {money(o.deposit)} of {money(o.price)}</span></span>
            <span className="row"><span className="pill" style={{ textTransform: "capitalize" }}>{o.status}</span>
              {o.status !== "delivered" && <button className="btn btn-chip" onClick={() => {
                setOrders((list) => list.map((x) => x.id === o.id
                  ? { ...x, status: nextOrderStatus(x.status) } : x));
                setToast(`${o.id} advanced to ${nextOrderStatus(o.status)}.`);
              }}>Advance</button>}</span></div>
          <div className="progress" style={{ marginTop: 10 }} role="progressbar"
            aria-valuenow={orderProgress(o.status)} aria-valuemin={0} aria-valuemax={100}>
            <div style={{ width: `${orderProgress(o.status)}%` }} /></div>
        </div>)}
      </div>}

      {view === "appointments" && <div className="card">
        <h2>Fittings &amp; appointments</h2>
        <table><thead><tr><th>Time</th><th>Client</th><th>Kind</th><th>Length</th></tr></thead>
          <tbody>{[...appointments].sort((a, b) => a.startMin - b.startMin).map((a) =>
            <tr key={a.id}><td>{minutesToTime(a.startMin)}</td><td>{a.client}</td>
              <td>{a.kind}</td><td>{a.durationMin} min</td></tr>)}</tbody></table>
        <div className="grid grid-3" style={{ marginTop: 16 }}>
          <div className="field"><label htmlFor="appt-client">Client</label>
            <input id="appt-client" value={apptClient} onChange={(e) => setApptClient(e.target.value)}
              placeholder="Client name" /></div>
          <div className="field"><label htmlFor="appt-time">Start</label>
            <select id="appt-time" value={apptTime} onChange={(e) => setApptTime(Number(e.target.value))}>
              {[540, 600, 660, 720, 780, 840, 900, 960, 1020].map((m) =>
                <option key={m} value={m}>{minutesToTime(m)}</option>)}
            </select></div>
          <div className="field"><label>&nbsp;</label>
            <button className="btn btn-primary" onClick={() => {
              const candidate = { id: `a${Date.now()}`, client: apptClient || "Walk-in",
                startMin: apptTime, durationMin: 45, kind: "Fitting" };
              const conflicts = appointmentConflicts(appointments, candidate);
              if (conflicts.length) {
                setToast(`Conflict with ${conflicts[0].client} at ${minutesToTime(conflicts[0].startMin)}. Pick another time.`);
                return;
              }
              setAppointments((list) => [...list, candidate]);
              setToast(`Booked ${candidate.client} at ${minutesToTime(apptTime)}.`);
            }}>Book fitting</button></div>
        </div>
      </div>}

      {view === "pricing" && <>
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="spread"><h2>Pricing</h2>
            <div className="row">
              {(["monthly", "yearly"] as const).map((c) =>
                <button key={c} className={`btn btn-chip ${cycle === c ? "active" : ""}`}
                  onClick={() => setCycle(c)} style={{ textTransform: "capitalize" }}>{c}</button>)}
              <select aria-label="Country" value={country} style={{ width: 150 }}
                onChange={(e) => setCountry(e.target.value)}>
                {REGIONAL_TIERS.flatMap((t) => t.countries).map((c) =>
                  <option key={c} value={c}>{c}</option>)}
              </select>
            </div></div>
          <p className="muted small">Regional pricing tiers keep Threadhaven reachable worldwide.
            Checkout activates through Stripe's signed webhook at deployment; nothing fakes success.</p>
        </div>
        <div className="grid grid-4">
          {PLANS.map((p) => { const r = regionalPrice(p, cycle, country); return (
            <div className="card" key={p.id} style={p.id === planId ? { borderColor: "var(--rose)" } : undefined}>
              <h3>{p.name}</h3>
              <p className="kpi">{money(r.price)}<span className="small muted">
                {p.id === "lifetime" ? " once" : cycle === "monthly" ? "/mo" : "/yr"}</span></p>
              <p className="muted small">{p.clients < 0 ? "Unlimited clients" : `${p.clients} clients`} ·
                {" "}{p.projects < 0 ? "unlimited projects" : `${p.projects} projects`} ·
                {" "}{p.teamSeats} seat{p.teamSeats > 1 ? "s" : ""} · virtual mannequin included</p>
              <button className={`btn ${p.id === planId ? "btn-primary" : ""}`}
                onClick={() => { setPlanId(p.id); setToast(`${p.name} selected. Checkout opens at deployment.`); }}>
                {p.id === planId ? "Current plan" : "Choose"}</button>
            </div>); })}
        </div>
        <div className="card" style={{ marginTop: 18 }}>
          <h3>Your usage on {plan.name}</h3>
          <p className="small muted">Clients: {clients.length}
            {plan.clients > 0 ? ` of ${plan.clients} (${quotaCheck(plan, clients.length, orders.length).clientsLeft} left)` : " (unlimited)"} ·
            Orders: {orders.length}
            {plan.projects > 0 ? ` of ${plan.projects}` : " (unlimited)"}.</p>
        </div>
      </>}

      {view === "notifications" && <>
        <div className="grid grid-2">
          <div className="card">
            <h2>Funny nudges</h2>
            <p className="muted small">Playful, never abusive. Quiet hours 10 PM–8 AM,
              at most one a day, opt-in only.</p>
            {([
              ["fittingTomorrow", { name: "Beatriz" }], ["inactive", {}],
              ["welcomeBack", { name: "Jerathel" }], ["deadline", { name: "Amara", days: 3 }],
              ["milestone", {}],
            ] as const).map(([kind, vars], i) =>
              <p key={kind}><span className="pill">{kind}</span>{" "}
                <span className="small">{pickNudge(kind, i + daysInactive, vars)}</span></p>)}
          </div>
          <div className="card">
            <h2>Icon mood</h2>
            <p className="mood-face">{MOOD_FACE[mood]} <span className="small muted">{mood}</span></p>
            <div className="slider-row"><label htmlFor="inactive">Days away</label>
              <input id="inactive" type="range" min={0} max={40} value={daysInactive}
                onChange={(e) => setDaysInactive(Number(e.target.value))} />
              <span>{daysInactive}d</span></div>
            <p className="muted small">Slack a week and the icon turns stern. Thirty days and it
              falls asleep. Deliver an order and it celebrates. Installed home-screen icons
              cannot self-change on every platform; the mood lives wherever the platform allows.</p>
            <div className="row">{(Object.keys(MOOD_FACE) as (keyof typeof MOOD_FACE)[]).map((m) =>
              <span key={m} className="pill">{MOOD_FACE[m]} {m}</span>)}</div>
          </div>
        </div>
      </>}

      {view === "settings" && <div className="card">
        <h2>Settings</h2>
        <p className="muted">Studio: Threadhaven Atelier · Derry, New Hampshire ·
          https://www.czernysystems.com</p>
        <p className="muted small">Data lives in this browser until the API is configured at
          deployment; the app says so plainly instead of pretending to sync. Demo records are
          labelled sample data and can be reset.</p>
        <div className="row">
          <button className="btn" onClick={() => {
            setClients(SEED_CLIENTS); setFabrics(SEED_FABRICS); setOrders(SEED_ORDERS);
            setAppointments(SEED_APPOINTMENTS); setMeasurements(DEFAULT_MEASUREMENTS);
            setToast("Demo data reset."); }}>Reset demo data</button>
          <button className="btn" onClick={() => setToast("Export is in the API at deployment; local data stays put.")}>
            Export studio data</button>
        </div>
      </div>}

      <footer className="muted small" style={{ marginTop: 28, textAlign: "center" }}>
        Threadhaven by Czerny Systems · We build it, you own it; you think it up, we code it up ·
        https://www.czernysystems.com
      </footer>

      <nav className="mobile-nav" aria-label="Studio mobile">
        {VIEWS.slice(0, 2).map((v) => <button key={v.id}
          className={view === v.id ? "active" : ""} onClick={() => setView(v.id)}>
          <span aria-hidden>{v.icon}</span>{v.label}</button>)}
        <button className="center-action" aria-label="Open virtual mannequin"
          onClick={() => setView("mannequin")}>✂</button>
        {VIEWS.slice(5, 7).map((v) => <button key={v.id}
          className={view === v.id ? "active" : ""} onClick={() => setView(v.id)}>
          <span aria-hidden>{v.icon}</span>{v.label}</button>)}
      </nav>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
