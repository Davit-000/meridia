import type { ResultCard } from '../tools/parseResults.ts';

function money(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price);
}

export function ResultCards({ cards }: { cards: ResultCard[] }) {
  if (cards.length === 0) {
    return null;
  }
  return (
    <ul className="result-cards">
      {cards.map((card) => (
        <li key={`${card.kind}:${card.slug}`}>
          {card.kind === 'instrument' ? (
            <article className="result-card">
              <p className="eyebrow">{card.category} · {card.environments.join(', ')}</p>
              <h3>{card.name}</h3>
              <p>{card.summary}</p>
              <p className="meta">
                {money(card.price)} · {card.weightGrams} g
                {card.batteryHours > 0 ? ` · ${card.batteryHours} h battery` : ' · no battery'}
                {card.inStock ? '' : ' · out of stock'}
              </p>
            </article>
          ) : (
            <article className="result-card doc">
              <p className="eyebrow">Doc</p>
              <h3>{card.title}</h3>
              <p>{card.summary}</p>
            </article>
          )}
        </li>
      ))}
    </ul>
  );
}
