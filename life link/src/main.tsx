import { useEffect, useState, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Siren,
  Activity,
  MapPin,
  MoveRight,
  MessageCircleHeart,
  Radio,
  Headset,
  CheckCircle2,
  Menu,
  HeartPulse,
} from "lucide-react";
import {
  Logo,
  portals,
  Dialog,
  Demo,
  data,
  Ctx,
  type State,
  type Row,
} from "./shared";
import "./style.css";
const Workspace = lazy(() => import("./workspace"));
const Emergency = lazy(() => import("./emergency"));
const Chat = lazy(() => import("./chat"));

function Landing({
  enter,
  signIn,
  chat,
}: {
  enter: (role: string, urgent?: boolean) => void;
  signIn: () => void;
  chat: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const [online, setOnline] = useState(false);
  useEffect(() => {
    const check = () =>
      fetch("/api/health", {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      })
        .then((res) => setOnline(res.ok))
        .catch(() => setOnline(false));
    check();
    const timer = window.setInterval(check, 15000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="landing" id="home">
      <header>
        <div className="container bar">
          <Logo />
          <nav className={menu ? "open" : ""} onClick={() => setMenu(false)}>
            <a href="#home">Home</a>
            <a href="#portals">Portals</a>
            <a href="#how">How it works</a>
            <button onClick={chat}>
              Ask Nani <MessageCircleHeart />
            </button>
          </nav>
          <div className="actions">
            <button className="signin" onClick={signIn}>
              Sign in <ArrowUpRight />
            </button>
            <button
              className="icon hamburger"
              aria-label="Navigation"
              onClick={() => setMenu(!menu)}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="hero">
          <div className="container heroInner">
            <div className="copy">
              <div className="eyebrow">
                <Activity /> Emergency care platform
              </div>
              <h1>
                Emergency care,
                <br />
                <em>without delay.</em>
              </h1>
              <p>
                One shared space for patients, ambulances and hospitals, from
                the first SOS to hospital handoff.
              </p>
              <div className="actions">
                <button
                  className="primary big"
                  onClick={() => enter("patient", true)}
                >
                  <Siren /> Emergency SOS
                </button>
                <a className="btn big" href="#portals">
                  Explore portals <ArrowRight />
                </a>
              </div>
              <Demo />
            </div>
            <div className="scene">
              <div className="ring" />
              <div className="orbit o1">+</div>
              <div className="orbit o2">+</div>
              <img
                src="/care.png"
                fetchPriority="high"
                alt="A miniature ambulance outside a hospital"
              />
              <div className="floating">
                <span>
                  <Radio />
                </span>
                <div>
                  <small>Network status</small>
                  <b>
                    <i
                      style={
                        online
                          ? undefined
                          : { background: "#8796aa", boxShadow: "none" }
                      }
                    />{" "}
                    {online ? "Online" : "Offline"}
                  </b>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id="portals" className="container portals">
          <div className="line">
            <h2>Choose your portal</h2>
            <small>
              <MapPin /> Nagpur, India
            </small>
          </div>
          <div className="portalList">
            {portals.map(({ role, title, icon: Icon, description }) => (
              <button
                key={role}
                className={"portal " + role}
                onClick={() => enter(role)}
              >
                <div className="line">
                  <span className="tile">
                    <Icon />
                  </span>
                  <ArrowUpRight />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </button>
            ))}
          </div>
          <small className="demoNote">
            Each portal opens a demo account. Use fictional details only.
          </small>
        </div>
        <section className="container how" id="how">
          <div className="eyebrow">
            <HeartPulse /> Emergency response
          </div>
          <h2>How it works</h2>
          <div className="grid">
            {[
              [
                Siren,
                "Start an SOS",
                "Confirm the demo, verify the code and choose a simulated case.",
              ],
              [
                Headset,
                "Coordinate pickup",
                "A driver accepts the request while the hospital prepares a bed and team.",
              ],
              [
                CheckCircle2,
                "Complete the handoff",
                "Follow the ambulance on the shared tracker until the hospital takes over.",
              ],
            ].map(([Icon, title, body], i) => (
              <article key={i}>
                <Icon />
                <h3>
                  {String(i + 1).padStart(2, "0")} · {String(title)}
                </h3>
                <p>{String(body)}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="container line">
        <Logo />
        <Demo />
      </footer>
    </div>
  );
}

function App() {
  const [key, setKey] = useState(sessionStorage.getItem("ll") || "");
  const [s, set] = useState<State | null>(null);
  const [page, go] = useState(""),
    [modal, show] = useState(""),
    [symptom, choose] = useState("");
  const [toast, say] = useState(""),
    [err, error] = useState(""),
    [busy, wait] = useState(false);
  const timer = useRef<number>(0),
    revision = useRef(0);
  function flash(t: string) {
    say(t);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => say(""), 3500);
  }
  function clear() {
    sessionStorage.removeItem("ll");
    set(null);
    setKey("");
    go("");
    show("");
    history.replaceState(null, "", "/");
  }
  async function request(path: string, body?: Row) {
    const res = await fetch("/api/" + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Authorization: key },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401 && path !== "login") clear();
    const result = await res.json();
    if (!res.ok) throw new Error(result.detail || "Please try again.");
    return result;
  }
  async function refresh() {
    const rev = ++revision.current;
    try {
      const st: State = await request("state");
      if (sessionStorage.getItem("ll") !== key || rev !== revision.current)
        return;
      set(st);
      const route = portals.find((p) => p.role === st.role)!.route;
      if (location.pathname !== route) history.replaceState(null, "", route);
    } catch (e) {
      flash((e as Error).message);
    }
  }
  useEffect(() => {
    if (!key) {
      if (location.pathname !== "/") show("login");
      return;
    }
    let stopped = false,
      ws: WebSocket,
      handle: number;
    function connect() {
      ws = new WebSocket(
        (location.protocol === "https:" ? "wss" : "ws") +
          "://" +
          location.host +
          "/api/ws",
      );
      ws.onopen = () => ws.send(key);
      ws.onmessage = refresh;
      ws.onclose = () => {
        if (!stopped) {
          refresh();
          handle = window.setTimeout(connect, 4000);
        }
      };
    }
    refresh();
    connect();
    return () => {
      stopped = true;
      window.clearTimeout(handle);
      ws.close();
    };
  }, [key]);
  async function login(d: Row, urgent = false) {
    if (busy) return;
    wait(true);
    error("");
    try {
      const r = await request("login", d);
      sessionStorage.setItem("ll", r.token);
      setKey(r.token);
      show(urgent ? "sos" : "");
      choose("");
      window.scrollTo(0, 0);
    } catch (e) {
      error((e as Error).message);
      show(d.register ? "register" : "login");
    } finally {
      wait(false);
    }
  }
  const enter = (role: string, urgent = false) =>
    login({ user: role, password: role + "123" }, urgent);
  const act = async (action: string, values: Row = {}, message = "") => {
    try {
      await request("action/" + action, { case: s?.case?.id, ...values });
      await refresh();
      if (message) flash(message);
      return true;
    } catch (e) {
      const msg = (e as Error).message;
      error(msg);
      flash(msg);
      return false;
    }
  };
  function close() {
    show("");
    error("");
  }
  function sos(value = "") {
    if (!s) {
      enter("patient", true);
      return;
    }
    close();
    if (s.case) go("Emergency SOS");
    else {
      choose(value);
      show("sos");
    }
  }
  function chat() {
    show("chat");
  }
  useEffect(() => {
    if (modal === "sos" && s?.case) {
      go("Emergency SOS");
      close();
    }
  }, [modal, s?.case?.id]);
  const register = modal === "register";
  return (
    <Suspense fallback={<div className="loading">Opening LifeLink…</div>}>
      {s ? (
        <Ctx.Provider value={{ s, act, go, sos, chat }}>
          <Workspace
            page={page}
            logout={async () => {
              await request("logout", {}).catch(() => {});
              clear();
              window.scrollTo(0, 0);
            }}
          />
          {modal === "sos" && (
            <Emergency initial={symptom} close={close} error={err} />
          )}
        </Ctx.Provider>
      ) : key ? (
        <div className="loading">
          <Logo /> Connecting to the local simulation…{" "}
          <button onClick={clear}>Go home</button>
        </div>
      ) : (
        <Landing enter={enter} signIn={() => show("login")} chat={chat} />
      )}
      {modal === "chat" && <Chat close={close} sos={() => sos()} />}
      {!key && (register || modal === "login") && (
        <Dialog
          title={register ? "Create a patient account" : "Sign in to LifeLink"}
          close={close}
        >
          <p>Local simulation · Use fictional details only.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              login({ ...data(e.currentTarget), register });
            }}
          >
            {register && (
              <label>
                Display name
                <input name="name" required />
              </label>
            )}
            <label>
              Username or email
              <input name="user" autoComplete="username" required />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                minLength={8}
                required
                autoComplete={register ? "new-password" : "current-password"}
              />
            </label>
            {err && <p className="error">{err}</p>}
            <button className="primary" disabled={busy}>
              {register ? "Create account" : "Sign in"} <MoveRight />
            </button>
          </form>
          <button
            className="link"
            onClick={() => {
              error("");
              show(register ? "login" : "register");
            }}
          >
            {register ? "Back to sign in" : "New patient? Create account"}
          </button>
          <h4>Try a demo workspace</h4>
          <div className="grid two">
            {portals.map((p) => (
              <button key={p.role} onClick={() => enter(p.role)}>
                <p.icon />
                {p.title}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Suspense>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
