export function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="text-center">
        <div
          className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"
          role="status"
          aria-label="Cargando"
        />
        <p className="mt-4 text-sm text-slate-500">Verificando sesión...</p>
      </div>
    </div>
  );
}
