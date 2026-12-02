import { useId } from 'react';
import { ELEMENTS } from '../domain/elements';
import type { Element, Pokemon } from '../domain/types';

export function TMSelect({
  pokemon,
  value,
  locked = false,
  onChange,
  context = '',
}: {
  pokemon: Pokemon;
  value: Element | null;
  locked?: boolean;
  onChange: (type: Element) => void;
  context?: string;
}) {
  const id = useId();
  return (
    <label className="tm-control" htmlFor={id} onClick={(event) => event.stopPropagation()}>
      <span className="tm-label">
        TM AOE <span>· tipo{locked ? ' · bloqueado' : ''}</span>
      </span>
      <select
        id={id}
        aria-label={`Tipo da TM AOE de ${pokemon.name}${context ? ` ${context}` : ''}`}
        value={value ?? ''}
        disabled={locked}
        onChange={(event) => {
          const type = event.target.value as Element;
          if (pokemon.types.includes(type)) onChange(type);
        }}
        style={{ color: value ? ELEMENTS[value].color : undefined }}
      >
        <option value="" disabled>
          Selecionar tipo
        </option>
        <optgroup label="Tipos naturais do Pokémon">
          {pokemon.types.map((type) => (
            <option key={type} value={type}>
              {ELEMENTS[type].icon} {ELEMENTS[type].label}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}
