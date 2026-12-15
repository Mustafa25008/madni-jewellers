export function Skeleton({ admin = false }: { admin?: boolean }) {
  return <div className={admin ? "skeleton adminSkeleton" : "skeleton"} role="status" aria-label="Loading" aria-busy="true">
    <div aria-hidden="true">
      <i /><i />
      <section>{Array.from({length: admin ? 7 : 4}, (_, i) => <i key={i} />)}</section>
    </div>
  </div>;
}
