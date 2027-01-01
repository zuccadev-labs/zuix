// Las pruebas de navegador corren en una red propia, separada de la del equipo.
//
// Chromium corta con ERR_NETWORK_CHANGED las conexiones que se están abriendo, también las de 127.0.0.1, cada vez que el
// equipo gana o pierde una dirección IP: un contenedor de Docker que arranca, la wifi que se reconecta. Un caso cualquiera
// fallaba entonces sin que la suite tuviera culpa. Aquí el proceso se vuelve a lanzar dentro de un espacio de red nuevo de
// Linux (`unshare`, sin permisos de administrador), donde nada cambia mientras corre.
//
// Se importa lo primero en cada runner. Lleva una interfaz con dirección porque, solo con `lo`, `navigator.onLine` es false, y sin
// IPv6 automática, que aparece un par de segundos después y es otro cambio de red.
// En GitHub Actions, fuera de Linux, sin `unshare` o con OWN_NETWORK=0 las pruebas siguen en la red del equipo.
import { spawnSync } from "node:child_process";

const SETUP =
  "ip link set lo up && ip link add zuix0 type veth peer name zuix1 && " +
  "ip link set zuix0 addrgenmode none && ip link set zuix1 addrgenmode none && ip link set zuix1 up && ip link set zuix0 up && " +
  'ip addr add 192.0.2.1/24 dev zuix0 && exec "$@"';
const command = (...args) => ["unshare", "--map-current-user", "--net", "--keep-caps", "sh", "-c", SETUP, "sh", ...args];

if (process.platform === "linux" && !process.env.GITHUB_ACTIONS && process.env.OWN_NETWORK === undefined && process.execve) {
  const [unshare, ...rest] = command("true");
  if (spawnSync(unshare, rest).status === 0)
    process.execve("/usr/bin/env", ["env", ...command(process.execPath, ...process.execArgv, ...process.argv.slice(1))], {
      ...process.env,
      OWN_NETWORK: "1",
    });
  console.log("AVISO: sin red propia (unshare no disponible): un cambio de red del equipo puede cortar una página.");
}
