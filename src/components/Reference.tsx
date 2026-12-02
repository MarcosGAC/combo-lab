import { useState } from 'react';
import { Search, Repeat2, MousePointer2, WandSparkles } from 'lucide-react';
import { ELEMENTS, TYPES, reaction, outgoing } from '../domain/elements';
import { ElementBadge } from './ElementBadge';
export function ReactionsReference() {
  const [query, setQuery] = useState('');
  return (
    <section className="reference-page">
      <div className="reference-title">
        <div>
          <span className="eyebrow">AS REGRAS DO SEU JOGO</span>
          <h1>Uma marca. Muitas possibilidades.</h1>
          <p>85 reações direcionais. Um grafo de possibilidades para sua equipe.</p>
        </div>
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Filtrar reações"
            placeholder="Filtrar por tipo ou reação"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="reaction-catalog">
        {TYPES.filter((t) =>
          `${ELEMENTS[t].label} ${outgoing(t)
            .map((to) => `${ELEMENTS[to].label} ${reaction(t, to)}`)
            .join(' ')}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        ).map((type) => (
          <article className="panel catalog-card" key={type}>
            <div className="catalog-title">
              <ElementBadge type={type} />
              <span>APLICA A MARCA</span>
            </div>
            {outgoing(type)
              .filter(
                (to) =>
                  !query ||
                  ELEMENTS[type].label.toLowerCase().includes(query.toLowerCase()) ||
                  `${ELEMENTS[to].label} ${reaction(type, to)}`
                    .toLowerCase()
                    .includes(query.toLowerCase()),
              )
              .map((to) => (
                <div className="catalog-reaction" key={to}>
                  <span style={{ color: ELEMENTS[to].color }}>
                    {ELEMENTS[to].icon} {ELEMENTS[to].label}
                  </span>
                  <strong>{reaction(type, to)}</strong>
                </div>
              ))}
          </article>
        ))}
      </div>
      <div className="info-banner">
        Normal → outro tipo: Echo. Outro tipo → Normal: Reverb. Normal → Normal não forma combo.
        Estas regras são independentes das vantagens e fraquezas tradicionais de Pokémon.
      </div>
    </section>
  );
}
export function Guide({ onExample }: { onExample: () => void }) {
  return (
    <section className="guide-page">
      <span className="eyebrow">DO PRIMEIRO POKÉMON AO CICLO PERFEITO</span>
      <h1>Pense em reações em cadeia.</h1>
      <p className="guide-lead">
        Uma habilidade aplica uma marca elemental. A próxima detona essa marca e deixa a sua
        própria. Conecte seis habilidades e volte ao início.
      </p>
      <div className="guide-cards">
        <article className="panel">
          <MousePointer2 size={30} />
          <h2>Monte a equipe</h2>
          <p>
            Escolha até seis Pokémon por nome, número ou forma. A TM AOE equipada só pode ser de um
            dos tipos naturais do Pokémon: Charizard, por exemplo, usa Fogo ou Voador.
          </p>
        </article>
        <article className="panel">
          <Repeat2 size={30} />
          <h2>Conecte as marcas</h2>
          <p>
            Água → Elétrico gera Conduction. Elétrico → Água gera Short Circuit. A direção importa,
            e a habilidade do sexto também precisa conectar à primeira.
          </p>
        </article>
        <article className="panel">
          <WandSparkles size={30} />
          <h2>Encontre seu ciclo</h2>
          <p>
            O otimizador testa ordens e habilidades, preenche lacunas e encontra o menor número de
            mudanças. Use cadeados para preservar escolhas e compare rotas com e sem Normal.
          </p>
        </article>
      </div>
      <div className="panel example-guide">
        <h2>Um ciclo para começar</h2>
        <div className="example-types">
          {(['water', 'electric', 'steel', 'ground', 'rock', 'normal'] as const).map((t, i) => (
            <span key={t}>
              <ElementBadge type={t} />
              {i < 5 && <span> → </span>}
            </span>
          ))}
          <span> ↻ Água</span>
        </div>
        <p>Conduction · Railgun · Iron Fault · Cave-in · Reverb · Echo</p>
        <button className="button primary" onClick={onExample}>
          Carregar equipe de exemplo
        </button>
      </div>
      <p className="info-banner">
        6/6 indica compatibilidade teórica. Duração de marcas, cooldowns e restrições de habilidades
        não foram fornecidos e não são simulados. Os tipos naturais e de cada forma vêm da PokéAPI e
        limitam a escolha da TM AOE.
      </p>
    </section>
  );
}
