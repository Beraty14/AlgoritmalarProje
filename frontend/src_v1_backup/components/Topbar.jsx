export default function Topbar({ view, views }) {
  const current = views[view] || { label: 'Sonuçlar', desc: 'Pipeline Sonuçları' };
  return (
    <div className="topbar">
      <span className="topbar-title">{current.label}</span>
      <span className="topbar-breadcrumb">/ {current.desc}</span>
      <div className="topbar-right">
        {/* Badges removed per user request */}
      </div>
    </div>
  );
}
