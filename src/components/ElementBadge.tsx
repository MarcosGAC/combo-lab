import { ELEMENTS } from '../domain/elements';
import type { Element } from '../domain/types';
export function ElementBadge({ type, small = false }: { type: Element; small?: boolean }) {
  const e = ELEMENTS[type];
  return (
    <span
      className={`element-badge ${small ? 'small' : ''}`}
      style={{ color: e.color, background: `${e.color}16`, borderColor: `${e.color}30` }}
    >
      <span aria-hidden="true">{e.icon}</span> {e.label}
    </span>
  );
}
