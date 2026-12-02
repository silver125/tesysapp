import type { ReactNode } from 'react';
import { CaretRight } from '@phosphor-icons/react';

type Props = { title: string; description: string; icon: ReactNode; tone?: string; onClick: () => void; badge?: number };
export default function ActionRow({ title, description, icon, tone = 'green', onClick, badge }: Props) {
  return <button type="button" className="action-row" onClick={onClick}>
    <span className={`action-row__icon action-row__icon--${tone}`} aria-hidden="true">{icon}</span>
    <span className="action-row__copy"><strong>{title}</strong><small>{description}</small></span>
    {badge !== undefined && badge > 0 && <span className="action-row__badge">{badge}</span>}
    <CaretRight size={20} aria-hidden="true" />
  </button>;
}
