import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { api } from "./api";
import { useAuth } from "./auth";
import type { Dashboard, Location, Shuttle, User } from "./types";

type View = "warehouse" | "dashboard" | "shuttle" | "users";

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

function Login() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn(username.trim(), password);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-mark" aria-hidden="true">W</div>
        <p className="eyebrow">WAREHOUSE OPERATIONS</p>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to view your warehouse workspace.</p>
        <form onSubmit={submit} className="form-stack">
          <label>
            Username
            <input
              autoComplete="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="login-footnote">Access is managed by your warehouse administrator.</p>
      </section>
    </main>
  );
}

function LoadingScreen() {
  return <main className="loading-screen" aria-live="polite">Connecting to your workspace…</main>;
}

export function App() {
  const { token, user, loading, signOut } = useAuth();
  const [view, setView] = useState<View>("warehouse");
  const [notice, setNotice] = useState("");

  if (loading) return <LoadingScreen />;
  if (!token || !user) return <Login />;

  const roleName = user.role[0].toUpperCase() + user.role.slice(1);
  const canViewDashboard = user.role === "admin" || user.role === "auditor";
  const canOperate = user.role === "admin" || user.role === "technician";

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setView("warehouse"); }}>
          <span className="brand-mark brand-mark-small" aria-hidden="true">W</span>
          <span>Northstar <strong>Warehouse</strong></span>
        </a>
        <div className="topbar-right">
          <span className="role-chip">{roleName}</span>
          <span className="user-name">{user.username}</span>
          <button className="button button-quiet" onClick={() => void signOut()}>Sign out</button>
        </div>
      </header>

      <div className="page-layout">
        <aside className="sidebar" aria-label="Main navigation">
          <p className="sidebar-label">WORKSPACE</p>
          <nav className="nav-list">
            <NavButton active={view === "warehouse"} onClick={() => setView("warehouse")}>Warehouse map</NavButton>
            {canViewDashboard && (
              <NavButton active={view === "dashboard"} onClick={() => setView("dashboard")}>Dashboard</NavButton>
            )}
            <NavButton active={view === "shuttle"} onClick={() => setView("shuttle")}>Shuttle status</NavButton>
            {user.role === "admin" && (
              <>
                <p className="sidebar-label sidebar-label-spaced">ADMINISTRATION</p>
                <NavButton active={view === "users"} onClick={() => setView("users")}>User management</NavButton>
              </>
            )}
          </nav>
          <div className="sidebar-note">
            <span className="status-dot" />
            <span>Warehouse systems online</span>
          </div>
        </aside>

        <main className="main-content">
          {notice && (
            <div className="notice notice-success" role="status">
              <span>{notice}</span>
              <button aria-label="Dismiss message" onClick={() => setNotice("")}>×</button>
            </div>
          )}
          {view === "warehouse" && (
            <WarehouseView
              token={token}
              user={user}
              canOperate={canOperate}
              onNotice={setNotice}
            />
          )}
          {view === "dashboard" && canViewDashboard && <DashboardView token={token} />}
          {view === "shuttle" && <ShuttleView token={token} />}
          {view === "users" && user.role === "admin" && <UsersView token={token} currentUser={user} onNotice={setNotice} />}
        </main>
      </div>
    </div>
  );
}

function NavButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button className={"nav-item" + (active ? " nav-item-active" : "")} aria-current={active ? "page" : undefined} onClick={onClick}>
      <span className="nav-item-icon" aria-hidden="true">{children === "Warehouse map" ? "▦" : children === "Dashboard" ? "◫" : children === "Shuttle status" ? "⇄" : "♙"}</span>
      {children}
    </button>
  );
}

function WarehouseView({
  token,
  user,
  canOperate,
  onNotice,
}: {
  token: string;
  user: User;
  canOperate: boolean;
  onNotice: (message: string) => void;
}) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState<Location | null>(null);
  const [modal, setModal] = useState<"load" | "unload" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  async function refresh() {
    try {
      const result = await api.map(token);
      setLocations(result);
      setUpdatedAt(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }));
      setError("");
      setSelected((previous) => previous ? result.find((item) => item.code === previous.code) ?? null : null);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [token]);

  const occupiedCount = useMemo(() => locations.filter((item) => item.status === "occupied").length, [locations]);
  const freeCount = Math.max(24 - occupiedCount, 0);
  const emptyLocations = locations.filter((item) => item.status === "free");

  async function loadPallet(input: {
    pallet_number: string;
    barcode: string;
    product_name: string;
    quantity: number;
    destination: string;
  }) {
    await api.load(token, input);
    setModal(null);
    onNotice("Pallet " + input.pallet_number + " loaded to " + input.destination + ".");
    await refresh();
  }

  async function unloadPallet() {
    if (!selected) return;
    const code = selected.code;
    await api.unload(token, code);
    setModal(null);
    onNotice("Pallet from " + code + " returned to A1 and removed from stock.");
    await refresh();
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OPERATIONS OVERVIEW</p>
          <h1>Warehouse map</h1>
          <p className="muted">See every location and manage pallet movement.</p>
        </div>
        {canOperate && (
          <button className="button button-primary" onClick={() => setModal("load")}><span aria-hidden="true">＋</span> Load pallet</button>
        )}
      </div>

      <div className="stat-strip">
        <StatCard label="Storage locations" value="24" detail="A1 is the transfer point" />
        <StatCard label="Occupied" value={String(occupiedCount)} detail="Pallets in storage" accent="red" />
        <StatCard label="Available" value={String(freeCount)} detail="Ready for a pallet" accent="green" />
        <StatCard label="Signed in as" value={user.role} detail={user.username} />
      </div>

      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <div className="content-grid">
        <section className="panel map-panel">
          <div className="panel-heading">
            <div>
              <h2>Floor layout</h2>
              <p className="muted">Select a location to inspect its status.</p>
            </div>
            <span className="updated-label">{updatedAt ? "Updated " + updatedAt : "Connecting…"}</span>
          </div>
          <div className="map-legend" aria-label="Location legend">
            <span><i className="legend-swatch swatch-free" />Free</span>
            <span><i className="legend-swatch swatch-occupied" />Occupied</span>
            <span><i className="legend-swatch swatch-transfer" />Transfer point</span>
          </div>
          <div className="map-scroll">
            <div className="warehouse-grid" role="group" aria-label="Warehouse map, 5 by 5">
              {locations.map((location) => (
                <button
                  key={location.code}
                  data-location={location.code}
                  data-status={location.status}
                  aria-label={location.code + " " + (location.is_transfer ? "transfer point" : location.status)}
                  aria-pressed={selected?.code === location.code}
                  className={
                    "map-tile " +
                    (location.is_transfer ? "tile-transfer" : location.status === "occupied" ? "tile-occupied" : "tile-free") +
                    (selected?.code === location.code ? " tile-selected" : "")
                  }
                  onClick={() => setSelected(location)}
                >
                  <strong>{location.code}</strong>
                  <span>{location.is_transfer ? "Transfer" : location.status === "occupied" ? "Occupied" : "Free"}</span>
                </button>
              ))}
              {loading && locations.length === 0 && <p className="grid-placeholder">Loading warehouse locations…</p>}
            </div>
          </div>
          <p className="map-caption">Rows 1–5 · Columns A–E · A1 is reserved for pallet transfers.</p>
        </section>

        <aside className="panel detail-panel">
          <p className="eyebrow">LOCATION DETAILS</p>
          {!selected ? (
            <div className="empty-detail"><span aria-hidden="true">⌖</span><h2>Select a location</h2><p className="muted">Pallet and location details will appear here.</p></div>
          ) : selected.is_transfer ? (
            <div className="detail-content">
              <span className="state-pill state-transfer">Transfer point</span>
              <h2>A1</h2>
              <p className="muted">Pallets enter and leave the warehouse through this shuttle point.</p>
              <div className="detail-divider" />
              <p className="detail-kicker">STORAGE CAPACITY</p>
              <p>24 pallet locations</p>
            </div>
          ) : selected.pallet ? (
            <div className="detail-content">
              <span className="state-pill state-occupied">Occupied</span>
              <h2>{selected.code}</h2>
              <div className="pallet-card">
                <p className="detail-kicker">PALLET</p><strong>{selected.pallet.number}</strong>
                <p className="detail-kicker">BARCODE</p><p>{selected.pallet.barcode}</p>
                <p className="detail-kicker">PRODUCT</p><p>{selected.pallet.product_name}</p>
                <p className="detail-kicker">QUANTITY</p><p>{selected.pallet.quantity.toLocaleString()}</p>
              </div>
              {canOperate && (
                <button className="button button-danger button-full" onClick={() => setModal("unload")}>Unload pallet</button>
              )}
            </div>
          ) : (
            <div className="detail-content">
              <span className="state-pill state-free">Available</span>
              <h2>{selected.code}</h2>
              <p className="muted">This storage location is free.</p>
              {canOperate && (
                <button className="button button-secondary button-full" onClick={() => setModal("load")}>Load a pallet</button>
              )}
            </div>
          )}
          {!canOperate && <p className="read-only-note">Read-only access · pallet movement is restricted to technicians and admins.</p>}
        </aside>
      </div>

      {modal === "load" && (
        <LoadDialog
          locations={emptyLocations}
          preferred={selected?.status === "free" ? selected.code : ""}
          onClose={() => setModal(null)}
          onSubmit={loadPallet}
        />
      )}
      {modal === "unload" && selected?.pallet && (
        <ConfirmDialog
          title={"Unload pallet from " + selected.code}
          description="This returns the pallet to A1 and removes it from warehouse stock."
          confirmLabel="Confirm unload"
          onClose={() => setModal(null)}
          onConfirm={unloadPallet}
        />
      )}
    </section>
  );
}

function StatCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  accent?: "red" | "green";
}) {
  return (
    <article className="stat-card">
      <p>{label}</p>
      <strong className={accent ? "stat-value stat-" + accent : "stat-value"}>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

function LoadDialog({
  locations,
  preferred,
  onClose,
  onSubmit,
}: {
  locations: Location[];
  preferred: string;
  onClose: () => void;
  onSubmit: (input: {
    pallet_number: string;
    barcode: string;
    product_name: string;
    quantity: number;
    destination: string;
  }) => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [destination, setDestination] = useState(preferred || locations[0]?.code || "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      await onSubmit({
        pallet_number: String(data.get("pallet_number")).trim(),
        barcode: String(data.get("barcode")).trim(),
        product_name: String(data.get("product_name")).trim(),
        quantity: Number(data.get("quantity")),
        destination,
      });
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="load-title">
        <div className="dialog-heading"><div><p className="eyebrow">PALLET INTAKE</p><h2 id="load-title">Load pallet to warehouse</h2></div><button className="icon-button" aria-label="Close" onClick={onClose}>×</button></div>
        <p className="muted">The pallet is recorded at A1 and transferred into a free storage location.</p>
        {locations.length === 0 ? <p className="notice notice-error">There are no free storage locations.</p> : (
          <form onSubmit={submit} className="form-stack">
            <label>Pallet number<input name="pallet_number" maxLength={48} required autoFocus /></label>
            <label>Barcode<input name="barcode" maxLength={96} required /></label>
            <label>Product name<input name="product_name" maxLength={120} required /></label>
            <label>Quantity<input name="quantity" type="number" min="1" max="1000000" step="1" required /></label>
            <label>Destination location
              <select value={destination} onChange={(event) => setDestination(event.target.value)} required>
                {locations.map((location) => <option key={location.code} value={location.code}>{location.code}</option>)}
              </select>
            </label>
            {error && <p className="notice notice-error" role="alert">{error}</p>}
            <div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Loading…" : "Confirm load"}</button></div>
          </form>
        )}
      </section>
    </div>
  );
}

function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-backdrop">
      <section className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description">
        <p className="eyebrow">PLEASE CONFIRM</p>
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-description" className="muted">{description}</p>
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <div className="dialog-actions"><button className="button button-quiet" onClick={onClose}>Keep pallet</button><button className="button button-danger" onClick={() => void confirm()} disabled={busy}>{busy ? "Unloading…" : confirmLabel}</button></div>
      </section>
    </div>
  );
}

function DashboardView({ token }: { token: string }) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    api.dashboard(token).then((data) => { if (!cancelled) setDashboard(data); }).catch((reason) => { if (!cancelled) setError(errorText(reason)); });
    return () => { cancelled = true; };
  }, [token]);

  return (
    <section>
      <div className="page-heading"><div><p className="eyebrow">INVENTORY INSIGHTS</p><h1>Occupancy dashboard</h1><p className="muted">Current storage use and the last seven days.</p></div></div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {!dashboard ? <p className="muted">Loading dashboard…</p> : (
        <>
          <div className="stat-strip dashboard-stats">
            <StatCard label="Occupied storage" value={String(dashboard.occupied)} detail="Pallet locations in use" accent="red" />
            <StatCard label="Free storage" value={String(dashboard.free)} detail="Available pallet locations" accent="green" />
            <StatCard label="Total capacity" value={String(dashboard.capacity)} detail="Storage locations · A1 excluded" />
          </div>
          <section className="panel chart-panel">
            <div className="panel-heading"><div><h2>Seven-day occupancy</h2><p className="muted">Daily end-of-day count of occupied storage locations.</p></div></div>
            <div className="chart-legend"><span><i className="legend-swatch swatch-occupied" />Occupied</span><span><i className="legend-swatch swatch-free" />Free capacity</span></div>
            <div className="history-chart" role="list" aria-label="Occupancy and free capacity over seven days">
              {dashboard.history.map((day) => {
                const occupiedWidth = Math.max(0, Math.min(100, (day.occupied / 24) * 100));
                return (
                  <div className="chart-row" role="listitem" key={day.date}>
                    <time dateTime={day.date}>{new Date(day.date + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>
                    <div className="bar-track" aria-label={day.occupied + " occupied, " + day.free + " free"}>
                      <span className="bar-occupied" style={{ width: occupiedWidth + "%" }} />
                      <span className="bar-free" style={{ width: (100 - occupiedWidth) + "%" }} />
                    </div>
                    <span className="chart-count">{day.occupied} / 24</span>
                    {day.is_sample && <span className="sample-tag">Sample</span>}
                  </div>
                );
              })}
            </div>
            <p className="chart-note">{dashboard.sample_history_note}</p>
          </section>
        </>
      )}
    </section>
  );
}

function ShuttleView({ token }: { token: string }) {
  const [shuttle, setShuttle] = useState<Shuttle | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    api.shuttle(token).then((data) => { if (!cancelled) setShuttle(data); }).catch((reason) => { if (!cancelled) setError(errorText(reason)); });
    return () => { cancelled = true; };
  }, [token]);

  return (
    <section>
      <div className="page-heading"><div><p className="eyebrow">WAREHOUSE EQUIPMENT</p><h1>Shuttle status</h1><p className="muted">Live status values stored by the warehouse API.</p></div></div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {!shuttle ? <p className="muted">Loading shuttle status…</p> : (
        <div className="shuttle-card panel">
          <div className="shuttle-icon" aria-hidden="true">⇄</div>
          <div className="shuttle-main"><p className="eyebrow">SHUTTLE IDENTIFIER</p><h2>{shuttle.identifier}</h2><span className="state-pill state-free">{shuttle.status}</span></div>
          <div className="battery-panel">
            <div className="battery-heading"><span>Battery level</span><strong>{shuttle.battery_percent}%</strong></div>
            <div className="battery-track" role="meter" aria-label="Shuttle battery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={shuttle.battery_percent}><span style={{ width: shuttle.battery_percent + "%" }} /></div>
            <p className="muted">Updated {new Date(shuttle.updated_at).toLocaleString()}</p>
          </div>
        </div>
      )}
      <p className="muted small-note">Shuttle movement and battery simulation are outside this demonstration.</p>
    </section>
  );
}

function UsersView({
  token,
  currentUser,
  onNotice,
}: {
  token: string;
  currentUser: User;
  onNotice: (message: string) => void;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetFor, setResetFor] = useState<number | null>(null);

  async function refresh() {
    try {
      setUsers(await api.users(token));
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  useEffect(() => { void refresh(); }, [token]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const created = await api.createUser(token, {
        username: String(data.get("username")).trim(),
        password: String(data.get("password")),
        role: String(data.get("role")) as "auditor" | "technician",
      });
      form.reset();
      setCreating(false);
      await refresh();
      onNotice("Created " + created.role + " account " + created.username + ".");
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  async function saveRole(event: FormEvent<HTMLFormElement>, userId: number) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const role = String(data.get("role")) as "auditor" | "technician";
    try {
      await api.updateUserRole(token, userId, role);
      await refresh();
      onNotice("Updated user role.");
    } catch (reason) {
      setError(errorText(reason));
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>, userId: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await api.resetPassword(token, userId, String(data.get("password")));
      form.reset();
      setResetFor(null);
      onNotice("Password reset. The user must sign in again.");
    } catch (reason) {
      setError(errorText(reason));
    }
  }

  async function removeUser(target: User) {
    if (!window.confirm("Remove access for " + target.username + "?")) return;
    try {
      await api.deleteUser(token, target.id);
      await refresh();
      onNotice("Removed access for " + target.username + ".");
    } catch (reason) {
      setError(errorText(reason));
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div><p className="eyebrow">ACCESS CONTROL</p><h1>User management</h1><p className="muted">Create accounts and manage warehouse roles.</p></div>
        <button className="button button-primary" onClick={() => setCreating((value) => !value)}>{creating ? "Cancel" : <><span aria-hidden="true">＋</span> Add user</>}</button>
      </div>
      <p className="permission-callout">Admin accounts manage access. New accounts can be auditors or technicians.</p>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {creating && (
        <form className="panel user-create-form" onSubmit={createUser}>
          <h2>Create a user</h2>
          <div className="user-form-grid">
            <label>Username<input name="username" minLength={3} maxLength={30} pattern="[A-Za-z0-9_.-]+" required /></label>
            <label>Temporary password<input type="password" name="password" minLength={12} maxLength={128} required /><small>Use 12–128 characters with no spaces.</small></label>
            <label>Role<select name="role" defaultValue="technician"><option value="technician">Technician</option><option value="auditor">Auditor</option></select></label>
            <div className="form-action-cell"><button className="button button-primary" disabled={busy}>{busy ? "Creating…" : "Create user"}</button></div>
          </div>
        </form>
      )}
      <section className="panel users-panel">
        <div className="panel-heading"><div><h2>Accounts</h2><p className="muted">Passwords are never displayed.</p></div><span className="count-badge">{users.length} users</span></div>
        <div className="users-table-wrap">
          <table className="users-table">
            <thead><tr><th>Username</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.username}</strong>{item.id === currentUser.id && <span className="you-tag">You</span>}</td>
                  <td>
                    {item.role === "admin" ? <span className="role-chip">Admin</span> : (
                      <form className="inline-role-form" onSubmit={(event) => void saveRole(event, item.id)}>
                        <select name="role" defaultValue={item.role} aria-label={"Role for " + item.username}><option value="auditor">Auditor</option><option value="technician">Technician</option></select>
                        <button className="button button-quiet button-small">Save</button>
                      </form>
                    )}
                  </td>
                  <td><span className={item.is_active ? "status-text status-active" : "status-text"}>{item.is_active ? "Active" : "Inactive"}</span></td>
                  <td>{new Date(item.date_joined).toLocaleDateString()}</td>
                  <td>
                    {item.role !== "admin" ? (
                      <div className="table-actions">
                        <button className="button button-quiet button-small" onClick={() => setResetFor(resetFor === item.id ? null : item.id)}>Reset password</button>
                        <button className="button button-quiet button-small text-danger" onClick={() => void removeUser(item)}>Remove</button>
                      </div>
                    ) : <span className="muted">Protected</span>}
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={5} className="empty-table">No accounts found.</td></tr>}
            </tbody>
          </table>
        </div>
        {resetFor !== null && (
          <form className="reset-password-form" onSubmit={(event) => void resetPassword(event, resetFor)}>
            <label>New password for {users.find((item) => item.id === resetFor)?.username}<input type="password" name="password" minLength={12} maxLength={128} required /></label>
            <button className="button button-secondary button-small">Set password</button>
          </form>
        )}
      </section>
    </section>
  );
}

