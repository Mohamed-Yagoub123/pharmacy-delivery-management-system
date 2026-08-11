import { describe, expect, it } from "vitest";
import { formatPhoneInput, formatPostalInput } from "./inputFormat";
import { orderTone, roleLabel, initials, postalFsa } from "./format";

describe("input formatting", () => {
  it("formats phone as 999-999-9999", () => {
    expect(formatPhoneInput("6135550123")).toBe("613-555-0123");
    expect(formatPhoneInput("613555")).toBe("613-555");
  });

  it("formats postal as A1A 1A1", () => {
    expect(formatPostalInput("k1p5n2")).toBe("K1P 5N2");
  });
});

describe("display helpers", () => {
  it("builds initials and role labels", () => {
    expect(initials("Gina", "Manager")).toBe("GM");
    expect(roleLabel("PHARMACY_STAFF")).toBe("Staff");
  });

  it("maps order tone classes", () => {
    expect(orderTone("CANCELLED")).toBe("is-danger");
    expect(orderTone("ASSIGNED")).toBe("is-warn");
    expect(orderTone("PENDING")).toBe("is-muted");
  });

  it("extracts postal FSA", () => {
    expect(postalFsa("K1P 5N2")).toBe("K1P");
    expect(postalFsa("k1r5j2")).toBe("K1R");
    expect(postalFsa("")).toBe("Other");
  });
});
