import { Sparkles } from 'lucide-react';
export function VariantButton({
  onClick,
  label,
  compact = false,
}: {
  onClick: () => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <button
      className={`variant-trigger ${compact ? 'compact' : ''}`}
      aria-label={label}
      title="Alternar entre normal, Mega e evoluções"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      <Sparkles size={12} />
      Formas / Evoluir
    </button>
  );
}
