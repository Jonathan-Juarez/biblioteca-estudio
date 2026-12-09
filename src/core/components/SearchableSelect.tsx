import { useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

// Selector desplegable con buscador integrado en un solo control
export function SearchableSelect({ options, value, placeholder, onChange }: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const currentLabel = options.find((o) => o.value === value)?.label ?? '';
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const visible = filter ? options.filter((o) => norm(o.label).includes(norm(filter))) : options;

  return (
    <div className="searchable-select">
      <input
        type="search"
        className="form-input"
        placeholder={placeholder}
        value={open ? filter : currentLabel}
        onFocus={() => { setFilter(''); setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => { setFilter(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && visible.length > 0) {
            e.preventDefault();
            onChange(visible[0].value);
            setOpen(false);
            setFilter('');
            e.currentTarget.blur();
          }
        }}
      />
      {open && (
        <div className="searchable-menu">
          {visible.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`searchable-option ${o.value === value ? 'active' : ''}`}
              onMouseDown={() => { onChange(o.value); setOpen(false); setFilter(''); }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
