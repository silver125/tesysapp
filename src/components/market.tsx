import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { Package, CaretRight, X } from '@phosphor-icons/react';
import { createPortal } from 'react-dom';

/* ──────────────────────────────────────────────────────────────
   Componentes de marketplace (estilo vitrine, photo-first)
   Inspirado em padrões de marketplace/comunidade.
   ────────────────────────────────────────────────────────────── */

/* ── Rail de categorias (atalhos com ícone, scroll horizontal) ── */
export interface CategoryItem {
  key: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
}

export function CategoryRail({ items, onSelect }: {
  items: CategoryItem[];
  onSelect: (key: string) => void;
}) {
  return (
    <div className="tessy-category-rail no-scrollbar">
      {items.map(item => (
        <button
          key={item.key}
          type="button"
          onClick={() => onSelect(item.key)}
          className="tessy-category-rail__item"
        >
          <span className="tessy-category-rail__icon" style={{
            background: item.active
              ? 'linear-gradient(135deg, rgba(245,130,32,0.16), rgba(255,196,140,0.26))'
              : 'var(--card)',
            border: `1px solid ${item.active ? 'rgba(245,130,32,0.45)' : 'var(--line)'}`,
            boxShadow: item.active ? '0 8px 20px rgba(245,130,32,0.18)' : '0 4px 14px rgba(85,96,130,0.06)',
            color: item.active ? 'var(--accent)' : 'var(--ink-2)',
            transition: 'all 0.2s var(--ease)',
          }}>
            {item.icon}
          </span>
          <span style={{
            fontSize: 10.5,
            fontWeight: item.active ? 700 : 560,
            color: item.active ? 'var(--accent-ink)' : 'var(--ink-2)',
            lineHeight: 1.1,
            textAlign: 'center',
          }}>
            {item.label}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ── Barra de filtros (chips arredondados com seta) ── */
export function FilterBar({ chips, active, onChange }: {
  chips: [string, string][];
  active: string;
  onChange: (value: string) => void;
}) {
  return (
    <div
      className="no-scrollbar"
      style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '2px 2px 12px' }}
    >
      {chips.map(([value, label]) => {
        const isActive = active === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(value)}
            style={{
              flexShrink: 0,
              padding: '8px 14px',
              borderRadius: 999,
              border: `1px solid ${isActive ? 'transparent' : 'var(--line)'}`,
              background: isActive ? 'var(--accent)' : 'var(--card)',
              color: isActive ? '#fff' : 'var(--ink-2)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: isActive ? '0 8px 18px rgba(245,130,32,0.22)' : 'none',
              transition: 'all 0.18s var(--ease)',
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Breadcrumb (início › seção) ── */
export function Breadcrumb({ items }: { items: string[] }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={`${item}-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              fontSize: 11.5,
              fontWeight: isLast ? 700 : 600,
              color: i === 0 ? 'var(--accent)' : isLast ? 'var(--ink)' : 'var(--ink-2)',
              textTransform: 'lowercase',
            }}>
              {item}
            </span>
            {!isLast && <span style={{ fontSize: 11, color: 'var(--muted)' }}>›</span>}
          </span>
        );
      })}
    </div>
  );
}

/* ── Grid de vitrine (2 colunas, photo-first) ── */
export function MarketGrid({ children }: { children: ReactNode }) {
  return (
    <div className="tessy-market-grid">
      {children}
    </div>
  );
}

/* ── Card de vitrine (foto grande + selos + preço/título) ── */
export function MarketCard({
  image,
  topLeft,
  topRight,
  highlight,
  highlightStrike,
  title,
  subtitle,
  tag,
  onClick,
  aspect = '4 / 5',
}: {
  image?: string;
  topLeft?: ReactNode;
  topRight?: ReactNode;
  highlight?: string;
  highlightStrike?: string;
  title: string;
  subtitle?: string;
  tag?: ReactNode;
  onClick?: () => void;
  aspect?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tessy-market-card lift"
    >
      <div className="catalog-thumbnail" style={{ aspectRatio: aspect }}>
        {image ? <img src={image} alt="" loading="lazy" /> : <Package size={32} weight="light" aria-hidden="true" />}
      </div>
      <div className="catalog-card-content">
        {(topLeft || topRight) && <div className="catalog-card-labels">{topLeft}{topRight}</div>}
        <strong className="catalog-card-title">{title}</strong>
        {subtitle && <span className="catalog-card-subtitle">{subtitle}</span>}
        {(highlight || highlightStrike) && <div className="catalog-card-price">{highlight}{highlightStrike && <del>{highlightStrike}</del>}</div>}
        {tag && <span className="catalog-card-tag">{tag}</span>}
      </div>
      <CaretRight className="catalog-card-arrow" size={18} aria-hidden="true" />
    </button>
  );
}

/* ── Selo flutuante sobre a foto (ex.: 15%, Amostra, data) ── */
export function PhotoBadge({ children, color = 'var(--success)', solid = true }: {
  children: ReactNode;
  color?: string;
  solid?: boolean;
}) {
  return (
    <span style={{
      padding: '4px 7px',
      borderRadius: 8,
      background: solid ? color : 'rgba(255,255,255,0.92)',
      color: solid ? '#fff' : 'var(--ink)',
      fontSize: 10,
      fontWeight: 700,
      letterSpacing: '0.02em',
      boxShadow: '0 6px 14px rgba(15,22,38,0.18)',
      maxWidth: 'min(100%, 7.5rem)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      lineHeight: 1.2,
      display: 'inline-block',
    }}>
      {children}
    </span>
  );
}

/* ── Botão circular de favoritar (canto da foto) ── */
export function SaveButton({ saved, onToggle }: { saved: boolean; onToggle: () => void }) {
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={e => { e.stopPropagation(); onToggle(); }}
      onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onToggle(); } }}
      style={{
        width: 30,
        height: 30,
        borderRadius: 999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(255,255,255,0.92)',
        boxShadow: '0 6px 14px rgba(15,22,38,0.18)',
        cursor: 'pointer',
      }}
    >
      <svg width="15" height="15" viewBox="0 0 24 24"
        fill={saved ? 'var(--accent)' : 'none'}
        stroke={saved ? 'var(--accent)' : '#6F7A90'} strokeWidth="2">
        <path d="M12 21s-7-4.5-9.5-9C1 9 2.5 5 6 5c2 0 3.2 1.2 4 2.3C10.8 6.2 12 5 14 5c3.5 0 5 4 3.5 7-2.5 4.5-9.5 9-9.5 9z" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/* Keep nested sheets locked until the final dialog closes. */
const sheetStack: HTMLDivElement[] = [];
let sheetBackground: { root: HTMLElement | null; inert: boolean; overflow: string } | null = null;

/* ── Bottom sheet (painel de detalhes do anúncio) ── */
export function Sheet({ open, onClose, children, label = 'Detalhes', centered = false }: {
  centered?: boolean;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label?: string;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current;
    if (!element) return;
    if (!sheetStack.length) {
      const root = document.getElementById('root');
      sheetBackground = { root, inert: root?.inert ?? false, overflow: document.body.style.overflow };
      document.body.style.overflow = 'hidden';
      if (root) root.inert = true;
    }
    const previousSheet = sheetStack.at(-1);
    if (previousSheet) previousSheet.inert = true;
    sheetStack.push(element);
    const field = centered ? element.querySelector<HTMLInputElement>('input[type="search"]') : null;
    (field ?? element).focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (sheetStack.at(-1) !== element) return;
      if (event.key === 'Escape') { event.preventDefault(); close.current(); }
      if (event.key !== 'Tab' || !dialog.current) return;
      const elements = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')).filter(el => el.getClientRects().length > 0);
      const first = elements[0]; const last = elements[elements.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const index = sheetStack.indexOf(element);
      if (index !== -1) sheetStack.splice(index, 1);
      const top = sheetStack.at(-1);
      if (top) top.inert = false;
      else if (sheetBackground) {
        document.body.style.overflow = sheetBackground.overflow;
        if (sheetBackground.root) sheetBackground.root.inert = sheetBackground.inert;
        sheetBackground = null;
      }
      if (previousFocus?.isConnected && !previousFocus.closest('[inert]')) previousFocus.focus();
      else top?.focus();
    };
  }, [open, centered]);
  if (!open) return null;
  return createPortal(
    <div className={centered ? "experience-sheet-overlay experience-sheet-overlay--center" : "experience-sheet-overlay"} onClick={onClose}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onClick={event => event.stopPropagation()} className="experience-sheet">
        <div className="experience-sheet-header"><span>{label}</span><button type="button" aria-label="Fechar painel" onClick={onClose}><X size={21} /></button></div>
        {children}
      </div>
    </div>, document.body,
  );
}
