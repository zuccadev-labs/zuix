// Panel de salud: gráficas y cifras de puntos, tarjetas apiladas, pestañas de carpeta y el menú en abanico. La silueta de la
// persona es un dibujo: cámbiala por una foto recortada.
import { Icon, type IconName } from "@zuccadev-labs/zuix-zicon";
import {
  AnalogClock,
  ArcMenu,
  Badge,
  Button,
  Card,
  Chip,
  IconButton,
  NotificationBadge,
  ParticleRing,
  SearchInput,
  Sparkline,
  Tabs,
} from "@zuccadev-labs/zuix-zui";
import { type ReactNode, useState } from "react";

const ECG = [
  6, 8, 9, 11, 9, 8, 6, 8, 11, 9, 7, 4, 3, 7, 9, 8, 7, 7, 5, 3, 2, 6, 7, 9, 7, 3, 7, 7, 4, 3, 7, 8, 9, 11, 13, 10, 8, 7, 7, 8, 10, 9, 8, 6,
  11, 12, 11, 8, 7, 7, 6, 4, 3, 3, 6, 7, 5, 6, 7,
];
const THIS_WEEK = [3, 4, 3, 5, 4, 4, 3, 3, 5, 7, 4, 5, 5, 6, 5, 5, 5, 4, 4, 3, 4, 5, 7, 6, 5, 4, 4, 3, 3, 4, 6, 9, 6, 5, 3, 5, 4, 5, 6, 5];
const LAST_WEEK = [3, 3, 5, 4, 5, 6, 7, 9, 7, 5, 5, 3, 5, 4, 5, 6, 9, 7, 4, 4, 3, 3, 5, 3, 4, 4, 4, 4, 5, 8, 5, 3, 3, 5, 4, 3, 5, 6, 4, 5];
const MENU = [
  { value: "history", label: "History", icon: "clock" },
  { value: "devices", label: "Devices", icon: "mobile" },
  { value: "dashboard", label: "Dashboard", icon: "squares-2x2", iconVariant: "solid" },
  { value: "activity", label: "Activity", icon: "chart-bar" },
  { value: "profile", label: "Profile", icon: "user" },
] as const;

function Dots({ value, unit, size }: { value: string; unit?: string; size?: "lg" }) {
  return (
    <span className="zd-dash__dots" data-size={size}>
      <b>{value}</b>
      {unit ? <small>{unit}</small> : null}
    </span>
  );
}

function CardTop({ title, note, actions }: { title: string; note: string; actions: ReactNode }) {
  return (
    <div className="zd-dash__row">
      <div>
        <h4 className="zd-dash__kicker">{title}</h4>
        <span className="zd-dash__when">{note}</span>
      </div>
      <div className="zd-dash__actions">{actions}</div>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div>
      <dt>
        <Icon name={icon} variant="solid" size={16} /> {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <Chip size="md">
      <span className="zd-dash__fact">{label}</span> {children}
    </Chip>
  );
}

function HeartRate() {
  return (
    <div className="zd-dash__rate">
      <div className="zd-dash__row">
        <p className="zd-dash__verdict">
          <Icon name="heart" variant="solid" size={16} /> Your heart rate has stayed normal this week.
        </p>
        <IconButton icon="arrow-down-tray" label="Download report" />
      </div>
      <div className="zd-dash__week">
        <Sparkline type="dots" rows={10} color={3} values={THIS_WEEK} label="Heart rate this week" locale="en-US" />
        <div>
          <Dots value="72" unit="bpm" />
          <span>Current week avg</span>
        </div>
        <Sparkline type="dots" rows={10} color={3} values={LAST_WEEK} label="Heart rate last week" locale="en-US" />
        <div>
          <Dots value="78" unit="bpm" />
          <span>Previous week avg</span>
        </div>
      </div>
      <p className="zd-dash__trend">
        <Icon name="arrow-down" size={14} /> Down 6 bpm from last week.
      </p>
      <div className="zd-dash__tiles">
        <div className="zd-dash__tile">
          <Dots value="79–127" unit="bpm" />
          <span>Last workout avg</span>
        </div>
        <div className="zd-dash__tile" data-solid="">
          <b>87%</b>
          <span>
            <Icon name="bolt" variant="solid" size={16} /> Heart efficiency
          </span>
        </div>
      </div>
    </div>
  );
}

const List = ({ items }: { items: string[] }) => (
  <ul className="zd-dash__list">
    {items.map((i) => (
      <li key={i}>{i}</li>
    ))}
  </ul>
);

export function HealthDashboard() {
  const [place, setPlace] = useState("dashboard");
  return (
    <div className="zd-dash zd-dash--health" lang="en">
      <header className="zd-dash__header">
        <span className="zd-dash__brand">
          <Icon name="heart" variant="solid" size={24} /> Pulse
        </span>
        <div className="zd-dash__search">
          <SearchInput placeholder="Search" aria-label="Search records" />
          <NotificationBadge count={1} dot label="Filters applied">
            <IconButton icon="adjustments-horizontal" label="Filters" variant="secondary" />
          </NotificationBadge>
        </div>
        <div className="zd-dash__actions">
          <IconButton icon="shield-check" label="Privacy" variant="secondary" />
          <IconButton icon="ellipsis-horizontal" label="More" variant="secondary" />
        </div>
      </header>

      <div className="zd-dash__main">
        <h3 className="zd-dash__hero">Check your heart’s health</h3>

        <Card variant="elevated" surface="elevated" padding="lg" stacked>
          <CardTop
            title="ECG"
            note="Last check, Feb 12, 2027"
            actions={
              <>
                <IconButton icon="adjustments-horizontal" label="Adjust ECG" variant="secondary" />
                <IconButton icon="arrow-down-tray" label="Download ECG" variant="secondary" />
                <IconButton icon="ellipsis-horizontal" label="More ECG actions" variant="secondary" />
              </>
            }
          />
          <div className="zd-dash__row zd-dash__row--end">
            <dl className="zd-dash__metrics">
              <Metric icon="clock" label="Duration" value="1 m 30 s" />
              <Metric icon="heart" label="Status" value="Normal" />
              <Metric icon="mobile" label="Device" value="Wrist sensor" />
            </dl>
            <Dots value="89" unit="bpm" size="lg" />
          </div>
          <Sparkline className="zd-dash__ecg" type="dots" rows={9} color={3} values={ECG} label="ECG" locale="en-US" />
        </Card>

        <div className="zd-dash__half">
          <Card padding="lg" className="zd-dash__record">
            <CardTop
              title="Record ECG"
              note="Last check, Feb 5, 2027"
              actions={<IconButton icon="ellipsis-horizontal" label="More recording actions" />}
            />
            <ParticleRing tone="danger" size="md">
              <Dots value="85" />
              <small>bpm</small>
            </ParticleRing>
            <Button variant="ghost" iconRight="play" className="zd-dash__start">
              Start now
            </Button>
          </Card>
          <Card variant="elevated" surface="elevated" padding="lg">
            <CardTop
              title="Devices (1)"
              note="Connected 2 days ago"
              actions={<IconButton icon="cog" label="Device settings" variant="secondary" />}
            />
            <div className="zd-dash__device">
              <span className="zd-dash__watch">
                <AnalogClock className="zd-dash__face" />
              </span>
              <b>Wrist sensor Series X</b>
            </div>
          </Card>
        </div>
      </div>

      <section className="zd-dash__person" aria-labelledby="zd-dash-person">
        <svg className="zd-dash__photo" viewBox="0 0 200 240" aria-hidden="true">
          <path d="M100 30c-28 0-44 20-43 47 1 23 10 40 22 49v16c-4 12-65 16-74 98h190c-9-82-70-86-74-98v-16c12-9 21-26 22-49 1-27-15-47-43-47z" />
        </svg>
        <h3 id="zd-dash-person" className="zd-dash__hero">
          Alex Rivera
        </h3>
        <span className="zd-dash__mail">alex@example.com</span>
        <b className="zd-dash__age">39 years</b>
        <div className="zd-dash__facts">
          <Fact label="Birth:">20/07/1987</Fact>
          <Fact label="Blood:">O+</Fact>
          <Fact label="ID:">3KF2-DW90D</Fact>
          <Fact label="Tel:">555-0142</Fact>
        </div>
        <Tabs
          variant="folder"
          label="Health record"
          items={[
            { value: "rate", label: "Heart rate", icon: "chart-bar", content: <HeartRate /> },
            {
              value: "allergies",
              label: "Allergies",
              badge: <Badge variant="solid">2</Badge>,
              content: <List items={["Penicillin", "Pollen"]} />,
            },
            {
              value: "diagnoses",
              label: "Diagnoses",
              badge: <Badge variant="solid">4</Badge>,
              content: <List items={["Mild asthma", "Migraine", "Low iron", "Seasonal rhinitis"]} />,
            },
          ]}
        />
      </section>

      <ArcMenu position="static" label="Main menu" items={MENU.map((m) => ({ ...m }))} value={place} onValueChange={setPlace} />
    </div>
  );
}
