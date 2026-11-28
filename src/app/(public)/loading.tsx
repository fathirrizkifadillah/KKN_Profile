export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-16 sm:px-6 lg:px-8">
      <div className="h-6 w-40 rounded-full bg-paper-deep" />
      <div className="mt-4 h-12 w-2/3 max-w-xl rounded-2xl bg-paper-deep" />
      <div className="mt-3 h-5 w-full max-w-2xl rounded-xl bg-paper-deep/80" />
      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-52 rounded-2xl border border-line bg-surface/70" />
        <div className="h-52 rounded-2xl border border-line bg-surface/70" />
        <div className="h-52 rounded-2xl border border-line bg-surface/70" />
      </div>
    </div>
  );
}
