const url = process.argv[2] ?? 'http://127.0.0.1:4000/health';
const timeoutMs = Number(process.argv[3] ?? 120_000);
const intervalMs = 400;

const start = Date.now();

while (Date.now() - start < timeoutMs) {
  try {
    const response = await fetch(url);

    if (response.ok) {
      console.log(`Backend listo en ${url}`);
      process.exit(0);
    }
  } catch {
    // El backend aún no acepta conexiones.
  }

  await new Promise((resolve) => setTimeout(resolve, intervalMs));
}

console.error(`Tiempo de espera agotado esperando al backend en ${url}`);
process.exit(1);
