import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  X,
  UserRound,
  Hospital,
  Ambulance,
  ShieldCheck,
  HeartPulse,
  Check,
  ChevronRight,
} from "lucide-react";
export const portals = [
  {
    role: "patient",
    title: "Patient",
    icon: UserRound,
    description: "Request help, find hospitals and manage your health.",
    route: "/user",
  },
  {
    role: "hospital",
    title: "Hospital",
    icon: Hospital,
    description: "Manage ER alerts, staff and hospital resources.",
    route: "/hospital",
  },
  {
    role: "ambulance",
    title: "Ambulance",
    icon: Ambulance,
    description: "Accept dispatches and coordinate patient pickup.",
    route: "/ambulance",
  },
  {
    role: "admin",
    title: "Super Admin",
    icon: ShieldCheck,
    description: "Monitor the network, fleet and system activity.",
    route: "/admin",
  },
];
export type Row = Record<string, any>;
export type Facility = {
  id: number;
  name: string;
  area: string;
  pos: number[];
  beds: Record<string, string>;
  stock: Row[];
  doctors: Row[];
  er: number;
  icu: number;
  score: number;
  km: number;
  load: number;
  minutes: number;
  accepting: boolean;
  parts: Record<string, number>;
  forecast: number[];
};
export type State = {
  serverTime: number;
  user: string;
  name: string;
  role: string;
  profile: Row;
  areas: Record<string, number[]>;
  case: Row | null;
  steps: string[];
  hospitals: Facility[];
  fleet: Row[];
  history: Row[];
  records: Row[];
  appointments: Row[];
  events: Row[];
  metrics: Row[];
  users: Row[];
  audit: Row[];
};
export const Ctx = createContext<{
  s: State;
  act: (action: string, values?: Row, message?: string) => Promise<boolean>;
  go: (page: string) => void;
  sos: (symptom?: string) => void;
  chat: () => void;
}>(null!);
export const useApp = () => useContext(Ctx);
export const dateTime = (n: number) =>
  new Date(n * 1000).toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const day = (date: string) =>
  new Date(date + "T12:00").toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return localDate(d);
};
export function localDate(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const data = (f: HTMLFormElement) => Object.fromEntries(new FormData(f));
export function Logo() {
  return (
    <a className="brand" href="/">
      <img alt="" src="/icon.svg" />
      Life<span>Link</span>
    </a>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogBody">
        <div className="line">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <HeartPulse />
      {children}
    </div>
  );
}
export function Stats({ items }: { items: (string | number)[][] }) {
  return (
    <div className="grid stats">
      {items.map(([key, value, unit]) => (
        <section key={key}>
          <small>{key}</small>
          <strong>
            {value} <small>{unit}</small>
          </strong>
        </section>
      ))}
    </div>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className={"badge " + children}>{children}</span>;
}
export function Submit({ children }: { children: ReactNode }) {
  return (
    <button className="primary" type="submit">
      <Check />
      {children}
    </button>
  );
}
export function Demo() {
  return (
    <span className="demo">
      <i /> Training mode / No emergency dispatch
    </span>
  );
}
export function Next({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="link" onClick={onClick}>
      {children}
      <ChevronRight />
    </button>
  );
}
export function Timeline({ events }: { events: Row[] }) {
  return (
    <div className="timeline">
      {events.map((e, i) => (
        <div key={i}>
          <b>{e.text}</b>
          <small>{dateTime(e.time)}</small>
        </div>
      ))}
    </div>
  );
}
