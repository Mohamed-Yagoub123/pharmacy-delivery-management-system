"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CANADIAN_PROVINCES, citiesForProvince } from "@/lib/canada";
import { formatPostalInput } from "@/lib/inputFormat";

export type AddressValues = {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
};

type Suggestion = {
  id?: string;
  label: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
};

export function CanadaAddressFields({
  value,
  onChange,
}: {
  value: AddressValues;
  onChange: (next: AddressValues) => void;
}) {
  const cityListId = useId();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cities = citiesForProvince(value.state);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function setField<K extends keyof AddressValues>(
    key: K,
    fieldValue: AddressValues[K]
  ) {
    onChange({ ...value, [key]: fieldValue });
  }

  function onAddressInput(text: string) {
    setField("addressLine1", text);
    if (timer.current) clearTimeout(timer.current);
    if (text.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const query = [text, value.city, value.state, "Canada"]
          .filter(Boolean)
          .join(", ");
        const res = await fetch(
          `/api/address/suggest?q=${encodeURIComponent(query)}`
        );
        const data = await res.json();
        setSuggestions(data.suggestions || []);
        setOpen(true);
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 350);
  }

  function pickSuggestion(s: Suggestion) {
    onChange({
      ...value,
      addressLine1: s.addressLine1 || value.addressLine1,
      city: s.city || value.city,
      state: s.state || value.state,
      // Only apply postal when API returned a precise house-level code.
      // Street-level Nominatim results often include a wrong area postal.
      postalCode: s.postalCode
        ? formatPostalInput(s.postalCode)
        : value.postalCode,
    });
    setSuggestions([]);
    setOpen(false);
  }

  return (
    <>
      <div className="field" ref={wrapRef} style={{ position: "relative" }}>
        <label>Address line 1</label>
        <input
          value={value.addressLine1}
          onChange={(e) => onAddressInput(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          autoComplete="off"
          required
          placeholder="Start typing street number and name"
        />
        {loading ? (
          <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: 4 }}>
            Searching…
          </div>
        ) : null}
        {open && suggestions.length > 0 ? (
          <div
            style={{
              position: "absolute",
              zIndex: 20,
              left: 0,
              right: 0,
              top: "100%",
              marginTop: 4,
              background: "white",
              border: "1px solid var(--line)",
              borderRadius: 10,
              boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
              maxHeight: 220,
              overflowY: "auto",
            }}
          >
            {suggestions.map((s, index) => (
              <button
                key={s.id || `${index}-${s.addressLine1}-${s.postalCode}-${s.city}`}
                type="button"
                onClick={() => pickSuggestion(s)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: "0.65rem 0.75rem",
                  border: "none",
                  borderBottom: "1px solid var(--line)",
                  background: "white",
                  cursor: "pointer",
                  fontSize: "0.9rem",
                }}
              >
                {s.label}
                {!s.postalCode ? (
                  <span
                    style={{
                      display: "block",
                      color: "var(--muted)",
                      fontSize: "0.78rem",
                      marginTop: 2,
                    }}
                  >
                    Postal code not confirmed — enter manually
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="field">
        <label>Address line 2</label>
        <input
          value={value.addressLine2 || ""}
          onChange={(e) => setField("addressLine2", e.target.value)}
          placeholder="Apt, suite, unit"
        />
      </div>

      <div className="form-grid-3">
        <div className="field">
          <label>City</label>
          <input
            list={cityListId}
            value={value.city}
            onChange={(e) => setField("city", e.target.value)}
            required
            placeholder="Select or type city"
          />
          <datalist id={cityListId}>
            {cities.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </div>
        <div className="field">
          <label>Province</label>
          <select
            value={value.state}
            onChange={(e) => {
              const next = e.target.value;
              const nextCities = citiesForProvince(next);
              onChange({
                ...value,
                state: next,
                city:
                  value.city && nextCities.includes(value.city) ? value.city : "",
              });
            }}
            required
          >
            <option value="">Select</option>
            {CANADIAN_PROVINCES.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Postal code</label>
          <input
            value={value.postalCode}
            onChange={(e) =>
              setField("postalCode", formatPostalInput(e.target.value))
            }
            required
            placeholder="A1A 1A1"
            maxLength={7}
            autoComplete="postal-code"
          />
        </div>
      </div>
    </>
  );
}
