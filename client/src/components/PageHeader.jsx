export default function PageHeader({ kicker, title, subtitle, actions }) {
  return (
    <div className="page-title-bar">
      <div>
        {kicker && <div className="page-kicker">{kicker}</div>}
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="card-actions">{actions}</div>}
    </div>
  )
}
