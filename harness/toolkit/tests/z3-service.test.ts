import { beforeAll, describe, expect, it } from "vitest";
import { Z3Service } from "../src/lib/z3-service.ts";

const z3 = new Z3Service();
beforeAll(async () => {
  await z3.initialize();
});

const decls = ["a", "b", "c", "d"].map((n) => `(declare-const ${n} Bool)`);
const sorted = (xs?: string[]) => [...(xs ?? [])].sort();

describe("Z3Service.checkSat", () => {
  it("reports sat", async () => {
    expect(await z3.checkSat(decls, ["(or a b)"])).toEqual({ status: "sat" });
  });

  it("reports unsat", async () => {
    expect(await z3.checkSat(decls, ["a", "(not a)"])).toEqual({ status: "unsat" });
  });

  it("reports a syntax error as unknown with error", async () => {
    const r = await z3.checkSat(decls, ["(and a"]);
    expect(r.status).toBe("unknown");
    expect(r.error).toBeTruthy();
  });

  it("reports an undeclared symbol as unknown with error", async () => {
    const r = await z3.checkSat(decls, ["(and a zzz)"]);
    expect(r.status).toBe("unknown");
    expect(r.error).toBeTruthy();
  });
});

describe("Z3Service.checkNamed", () => {
  it("returns the minimal core of an inconsistent base and skips queries", async () => {
    const r = await z3.checkNamed(
      decls,
      [
        { name: "x1", formula: "(xor a b)" },
        { name: "x2", formula: "(xor b c)" },
        { name: "x3", formula: "(xor c a)" },
        { name: "u", formula: "(or d a b c)" },
      ],
      [["a"]],
    );
    expect(r.base.status).toBe("unsat");
    expect(sorted(r.base.core)).toEqual(["x1", "x2", "x3"]);
    expect(r.queries).toEqual([]);
  });

  it("answers assumption queries with cores (RFC example)", async () => {
    const r = await z3.checkNamed(
      decls,
      [
        { name: "r1", formula: "(=> a b)" },
        { name: "r2", formula: "(=> a c)" },
        { name: "r3", formula: "(xor b c)" },
      ],
      [["a"], ["(not a)"], ["b"], ["(not b)"]],
    );
    expect(r.base).toEqual({ status: "sat" });
    expect(r.queries).toHaveLength(4);
    expect(r.queries[0].status).toBe("unsat");
    expect(sorted(r.queries[0].core)).toEqual(["r1", "r2", "r3"]);
    expect(r.queries[1]).toEqual({ status: "sat" });
    expect(r.queries[2]).toEqual({ status: "sat" });
    expect(r.queries[3]).toEqual({ status: "sat" });
  });

  it("reports a syntax error as unknown", async () => {
    const r = await z3.checkNamed(decls, [{ name: "bad", formula: "(and a" }], [["a"]]);
    expect(r.base.status).toBe("unknown");
    expect(r.queries).toEqual([]);
  });
});
