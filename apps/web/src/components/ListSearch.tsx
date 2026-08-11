"use client";

import { useMemo, useState } from "react";

export function ListSearch({
  placeholder = "Search…",
  value,
  onChange,
}: {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="field" style={{ maxWidth: 320, margin: 0 }}>
      <label className="sr-only">Search</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search"
      />
    </div>
  );
}

export function useClientFilter<T>(
  items: T[],
  query: string,
  getText: (item: T) => string
) {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => getText(item).toLowerCase().includes(q));
  }, [items, query, getText]);
}

export function SearchableTableShell({
  placeholder,
  children,
}: {
  placeholder: string;
  children: (query: string, setQuery: (q: string) => void) => React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  return (
    <div className="page" style={{ gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <ListSearch placeholder={placeholder} value={query} onChange={setQuery} />
      </div>
      {children(query, setQuery)}
    </div>
  );
}
