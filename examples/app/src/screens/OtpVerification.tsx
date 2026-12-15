"use client";
import { useRef, useState } from "react";
import { Button, Card, OTPInput, type OTPInputProps } from "@zuccadev-labs/zuix-zui";

type Status = NonNullable<OTPInputProps["status"]>;

/**
 * Verificación de un código por SMS con la variante `matrix`. El servidor se simula: tras 900 ms, 000000 es un código
 * incorrecto y cualquier otro se da por bueno. El título y el subtítulo son de la pantalla, no del componente.
 */
export function OtpVerification() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const verify = (value: string) => {
    setStatus("verifying");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(value === "000000" ? "error" : "verified"), 900);
  };
  const reset = () => {
    clearTimeout(timer.current);
    setCode("");
    setStatus("idle");
  };

  return (
    <Card className="app-demo app-otp-verify" data-testid="i-otp-verify">
      <div className="app-otp-verify__head">
        <h3 className="app-otp-verify__title">Check your phone</h3>
        <p className="app-muted">
          {status === "verified" ? (
            "Your number has been verified"
          ) : (
            <>
              Enter the code we sent to <span className="app-otp-verify__phone">+1 (415) 555-0172</span>
            </>
          )}
        </p>
      </div>
      <OTPInput
        variant="matrix"
        groups={[3, 3]}
        value={code}
        onChange={(next) => {
          setCode(next);
          // Corregir el código tras un error vuelve al estado de partida.
          if (status === "error") setStatus("idle");
        }}
        onComplete={verify}
        status={status}
        name="sms-code"
        label="Code we sent to your phone"
      />
      <p className="app-muted">
        Status: <output data-testid="i-otp-verify-status">{status}</output>
      </p>
      <Button variant="ghost" size="sm" onClick={reset} data-testid="i-otp-verify-reset">
        Use another code
      </Button>
    </Card>
  );
}
