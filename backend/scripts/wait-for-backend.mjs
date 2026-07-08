const host = process.env.BACKEND_URL ?? 'http://127.0.0.1:4000';
const healthUrl = `${host.replace(/\/$/, '')}/health`;
const maxAttempts = Number(process.env.BACKEND_WAIT_ATTEMPTS ?? 60);
const delayMs = Number(process.env.BACKEND_WAIT_DELAY_MS ?? 500);

async function waitForBackend() {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(healthUrl, { signal: AbortSignal.timeout(2_000) });

      if (response.ok) {
        console.log(`Backend listo (${healthUrl}).`);
        return;
      }
    } catch {
      // El backend aún no está disponible.
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) => {
        setTimeout(resolve, delayMs);
      });
    }
  }

  console.error(`Backend no respondió en ${healthUrl} tras ${maxAttempts} intentos.`);
  console.error('Inicia el backend con: npm run dev:backend');
  process.exit(1);
}

await waitForBackend();
