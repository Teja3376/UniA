export interface CountCard {
  label: string;
  value: number | string;
  tone?: 'pass' | 'fail';
}

const TONE = { pass: 'text-success', fail: 'text-danger' };

export function CountCards({ cards }: { cards: CountCard[] }) {
  return (
    <div className="mb-3.5 grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
      {cards.map((card) => (
        <div key={card.label} className="rounded-lg bg-muted px-3 py-2.5">
          <span className="text-xs text-ink-2">{card.label}</span>
          <b className={`block text-2xl font-medium ${card.tone ? TONE[card.tone] : ''}`}>
            {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
          </b>
        </div>
      ))}
    </div>
  );
}

export default CountCards;
