/** 页面分包加载中的骨架屏（通常只在首次进入、预取尚未完成时一闪而过） */
export default function PageSkeleton() {
  return (
    <div className="page-skeleton" aria-busy="true" aria-label="加载中">
      <div className="skeleton" style={{ width: 140, height: 32, marginBottom: 18 }} />
      <div className="stack">
        <div className="skeleton" style={{ height: 68, borderRadius: 26 }} />
        <div className="skeleton" style={{ height: 68, borderRadius: 26 }} />
        <div className="skeleton" style={{ height: 160, borderRadius: 26 }} />
      </div>
    </div>
  )
}
