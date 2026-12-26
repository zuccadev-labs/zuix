import { Alert } from "@zuccadev-labs/zuix-zui";

export default function AlertDemo() {
  return (
    <>
      <Alert tone="success" title="Changes saved">
        Your profile is up to date.
      </Alert>
      <Alert tone="warning" title="Storage almost full">
        Free up space to keep syncing.
      </Alert>
    </>
  );
}
