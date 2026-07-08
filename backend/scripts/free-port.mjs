import { execSync } from 'node:child_process';

const ports = process.argv.slice(2).map(Number).filter((port) => Number.isFinite(port) && port > 0);

if (ports.length === 0) {
  ports.push(4000);
}

function freePortWindows(targetPort) {
  try {
    const output = execSync(`netstat -ano | findstr :${targetPort}`, { encoding: 'utf8' });
    const pids = new Set();

    for (const line of output.split('\n')) {
      if (!line.includes('LISTENING')) {
        continue;
      }

      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];

      if (pid && pid !== '0') {
        pids.add(pid);
      }
    }

    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
        console.log(`Liberado puerto ${targetPort} (PID ${pid}).`);
      } catch {
        // El proceso pudo terminar entre netstat y taskkill.
      }
    }
  } catch {
    // No hay procesos escuchando en el puerto.
  }
}

function freePortUnix(targetPort) {
  try {
    const pid = execSync(`lsof -ti tcp:${targetPort}`, { encoding: 'utf8' }).trim();

    if (pid) {
      execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
      console.log(`Liberado puerto ${targetPort} (PID ${pid}).`);
    }
  } catch {
    // No hay procesos escuchando en el puerto.
  }
}

for (const port of ports) {
  if (process.platform === 'win32') {
    freePortWindows(port);
  } else {
    freePortUnix(port);
  }
}
