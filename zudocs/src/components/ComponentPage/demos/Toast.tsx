import { Button, useToast } from "@zuccadev-labs/zuix-zui";

export default function ToastDemo() {
  const { toast, promise } = useToast();
  return (
    <>
      <Button onClick={() => toast({ title: "Changes saved", description: "Your profile is up to date.", intent: "success" })}>
        Show toast
      </Button>
      <Button
        onClick={() =>
          void promise(new Promise((resolve) => setTimeout(() => resolve("0.3.0"), 1500)), {
            loading: "Deploying…",
            success: (version) => ({ title: "Deployed", description: `Version ${String(version)} is live.` }),
            error: "Deploy failed",
          })
        }
      >
        Deploy (promise)
      </Button>
    </>
  );
}
