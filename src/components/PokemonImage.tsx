import { useState } from 'react';
import type { Pokemon } from '../domain/types';
export function PokemonImage({
  pokemon,
  className = '',
}: {
  pokemon: Pokemon;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return failed || !pokemon.image ? (
    <span className={`image-fallback ${className}`} role="img" aria-label={pokemon.name}>
      ◒
    </span>
  ) : (
    <img
      className={className}
      src={pokemon.image}
      alt={pokemon.name}
      loading="lazy"
      onError={(e) => {
        if (e.currentTarget.src !== pokemon.sprite && pokemon.sprite)
          e.currentTarget.src = pokemon.sprite;
        else setFailed(true);
      }}
    />
  );
}
