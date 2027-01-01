// Panel de un equipo: capacidad de los discos, salud, temperatura y rendimiento. Todo son piezas de zui; aquí solo hay
// datos y el reparto en filas.
import { Badge, Card, CircularProgress, Gauge, Sparkline } from "@zuccadev-labs/zuix-zui";

const DRIVES = [
  { name: "Work drive", used: 13448, total: 18000 },
  { name: "Backup", used: 860, total: 1120 },
  { name: "Media", used: 32, total: 90 },
  { name: "Unassigned", used: 1223, total: 1223, free: true },
];
const READ = [2, 2, 2, 3, 3, 3, 3, 2.6, 2.6, 4.6, 5.8, 5.8, 5.2, 7, 7, 6.8, 7, 7, 7, 7];
const WRITE = [7, 7, 7, 6.8, 6.8, 6.8, 6.8, 6.5, 6.5, 4.4, 4, 4, 4.5, 4.5, 4.8, 4.8, 5.2, 5.2, 5.4, 5.4];
const gb = (n: number) => n.toLocaleString("en-US");

function Figure({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="zd-dash__figure">
      <dt>{label}</dt>
      <dd>
        <b>{value}</b> {unit}
      </dd>
    </div>
  );
}

export function HardwarePanel() {
  return (
    <div className="zd-dash zd-dash--hardware" lang="en">
      <Card variant="elevated" surface="elevated" className="zd-dash__bar">
        <h3 className="zd-dash__title">Hardware analytics</h3>
        <Badge tone="info">System</Badge>
      </Card>

      <Card variant="elevated" surface="elevated" padding="lg">
        <div className="zd-dash__row">
          <h4 className="zd-dash__heading">Capacity</h4>
          <span className="zd-dash__note">
            3 partitions, <b>20.2 TB</b>
          </span>
        </div>
        <ul className="zd-dash__drives">
          {DRIVES.map((d) => (
            <li key={d.name}>
              <CircularProgress
                variant="disc"
                striped={d.free}
                size="xl"
                tone="info"
                value={(d.used / d.total) * 100}
                label={d.name}
                valueText={d.free ? `${gb(d.used)} GB free` : `${gb(d.used)} of ${gb(d.total)} GB`}
              />
              <span>{d.name}</span>
              <b>{d.free ? `${gb(d.used)} GB` : `${gb(d.used)} / ${gb(d.total)} GB`}</b>
            </li>
          ))}
        </ul>
      </Card>

      <Card variant="elevated" surface="elevated" padding="lg" className="zd-dash__pair">
        <section>
          <h4 className="zd-dash__heading">Health</h4>
          <Gauge
            variant="scale"
            size="lg"
            value={96}
            valueFormat={{ style: "unit", unit: "percent" }}
            label="Health"
            hint="Works steadily"
            locale="en-US"
            zones={[
              { to: 25, tone: "danger", label: "Bad" },
              { to: 75, tone: "warning", label: "Medium" },
              { to: 100, tone: "info", label: "Great" },
            ]}
          />
        </section>
        <section>
          <h4 className="zd-dash__heading">Temperature</h4>
          <Gauge
            variant="spectrum"
            size="lg"
            value={32}
            label="Temperature"
            locale="en-US"
            valueFormat={{ style: "unit", unit: "celsius" }}
            zones={[
              { to: 30, tone: "info", label: "Low" },
              { to: 65, tone: "warning", label: "Medium" },
              { to: 100, tone: "danger", label: "High" },
            ]}
          />
        </section>
      </Card>

      <Card variant="elevated" surface="elevated" padding="lg">
        <h4 className="zd-dash__heading">Real-time performance</h4>
        <div className="zd-dash__pair">
          <section>
            <Sparkline type="area" curve="linear" color={1} values={READ} label="Read speed" locale="en-US" />
            <dl className="zd-dash__figures">
              <Figure label="Read" value="740.2" unit="MB/s" />
              <Figure label="Total written" value="6,785" unit="GB" />
            </dl>
          </section>
          <section>
            <Sparkline type="area" curve="linear" color={2} values={WRITE} label="Write speed" locale="en-US" />
            <dl className="zd-dash__figures">
              <Figure label="Write" value="345.1" unit="MB/s" />
              <Figure label="Total read" value="5,237" unit="GB" />
            </dl>
          </section>
        </div>
      </Card>
    </div>
  );
}
