export default function Loading() {
  return (
    <div className="route-loading" role="status">
      <span className="loading-indicator" aria-hidden="true" />
      <span>Loading workspace…</span>
    </div>
  );
}
