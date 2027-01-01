import { useState } from "react";
import { Container, Page, PageHeader, Stack } from "@zuccadev-labs/zuix-zout";
import {
  ArcMenu,
  Button,
  Card,
  CardHeader,
  Chip,
  Combobox,
  ConfirmDialog,
  Gauge,
  ParticleRing,
  Sparkline,
  Tabs,
} from "@zuccadev-labs/zuix-zui";
import "@zuccadev-labs/zuix-tokens/skins.css";

const SKINS = ["glass", "liquid", "flat", "dots", "brutal", "soft", "clay", "tactile", "terminal", "tonal", "swiss", "neon", "mica"];

export function SkinsScreen() {
  const [skin, setSkin] = useState("brutal");
  const [place, setPlace] = useState("dashboard");
  const [last, setLast] = useState("");
  return (
    <Page>
      <Container>
        <Stack gap={5}>
          <PageHeader title="Skins" description="The same components in every visual style." />
          <div className="row" role="group" aria-label="Skin">
            {SKINS.map((s) => (
              <Chip key={s} selected={s === skin} onClick={() => setSkin(s)}>
                {s}
              </Chip>
            ))}
          </div>
          <div id="sk-zone" data-skin={skin}>
            <Stack gap={4}>
              <Card stacked>
                <CardHeader title="Heart rate" />
                <Sparkline label="Heart rate" type="dots" values={[4, 7, 3, 9, 6, 8]} />
                <Gauge label="Health" value={96} variant="scale" />
              </Card>
              <Combobox
                aria-label="Device"
                options={[
                  { value: "a", label: "Aurora" },
                  { value: "b", label: "Borealis" },
                ]}
              />
              <ConfirmDialog trigger={<Button>Reset</Button>} title="Reset the device?" confirmLabel="Reset now" />
              <Tabs
                variant="folder"
                label="Record"
                items={[
                  { value: "rate", label: "Rate", content: "72 bpm" },
                  { value: "allergies", label: "Allergies", content: "None" },
                  { value: "notes", label: "Notes", content: "Two notes" },
                ]}
              />
              <ParticleRing active size="sm">
                <strong>85</strong>
              </ParticleRing>
            </Stack>
            <ArcMenu
              id="sk-arc"
              label="Main menu"
              value={place}
              onValueChange={setPlace}
              items={[
                { value: "history", label: "History", icon: "clock" },
                { value: "devices", label: "Devices", icon: "mobile", color: "chart-3" },
                { value: "dashboard", label: "Dashboard", icon: "squares-2x2", iconVariant: "solid" },
                { value: "activity", label: "Activity", icon: "chart-bar", onSelect: () => setLast("activity") },
                { value: "off", label: "Offline", icon: "user", disabled: true },
              ]}
            />
            <output id="sk-place">{`${place} ${last}`.trim()}</output>
          </div>
        </Stack>
      </Container>
    </Page>
  );
}
