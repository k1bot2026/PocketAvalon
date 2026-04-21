import './DisconnectBanner.css';

export interface DisconnectBannerProps {
  disconnectedNames: string[];
}

export function DisconnectBanner({ disconnectedNames }: DisconnectBannerProps) {
  if (disconnectedNames.length === 0) return null;

  const label = disconnectedNames.length === 1
    ? `${disconnectedNames[0]} verloor verbinding`
    : `${disconnectedNames.length} spelers verloren verbinding`;

  return (
    <div className="pa-dc-banner" role="status">
      <span className="pa-dc-banner-dot" aria-hidden />
      <span className="pa-dc-banner-text">{label}</span>
    </div>
  );
}
