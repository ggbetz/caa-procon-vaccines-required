import { describe, expect, it } from "vitest";
import { commands } from "../src/reconstruction.ts";
import { paths } from "../src/core/project.ts";

const dir = "harness/toolkit/tests/fixtures/global";
const validate = (name: string, ...positionals: string[]) =>
  commands["reconstruction validate"].run({ paths: paths(`${dir}/${name}`), positionals, force: false });
const global = async (name: string) =>
  (await validate(name)).results.filter((r) => /relations-|statement-forced/.test(r.id));

describe("global test (RFC 0005 §5.5)", () => {
  it("A >< B, B >< C, C >< A over map and two files: inconsistent, core with files", async () => {
    const rs = await global("inconsistent-cycle");
    expect(rs.map((r) => [r.id, r.severity])).toEqual([["reconstruction.relations-inconsistent", "error"]]);
    const m = rs[0].message;
    expect(m).toMatch(/\[A\] >< \[B\] \(.*reconstructions\/map\.argdown:2\)/);
    expect(m).toMatch(/\[B\] >< \[C\] \(.*arguments\/a\.argdown:\d+\)/);
    expect(m).toMatch(/\[C\] >< \[A\] \(.*arguments\/b\.argdown:\d+\)/);
    expect(m).not.toContain("Z1");
  });

  it("A +> B, A +> C, B >< C: [A] is logically false", async () => {
    const rs = await global("forced-false");
    expect(rs.map((r) => [r.id, r.severity])).toEqual([["reconstruction.statement-forced", "warning"]]);
    expect(rs[0].message).toContain("[A] is logically false");
    expect(rs[0].message).toContain("map.argdown");
  });

  it("A >< B, A +> B, B +> A: inconsistent", async () => {
    expect((await global("inconsistent-support")).map((r) => r.id)).toEqual(["reconstruction.relations-inconsistent"]);
  });

  it("inference P to C and C >< P: [P] false, [C] true", async () => {
    const rs = await global("forced-inference");
    expect(rs.map((r) => r.id)).toEqual(["reconstruction.statement-forced", "reconstruction.statement-forced"]);
    const msgs = rs.map((r) => r.message);
    expect(msgs.some((m) => m.startsWith("[P] is logically false") && m.includes("<X> (2) [C] from (1) [P]"))).toBe(true);
    expect(msgs.some((m) => m.startsWith("[C] is logically true"))).toBe(true);
  });

  it("untitled statements of different files are distinct atoms", async () => {
    expect(await global("untitled")).toEqual([]);
  });

  it("coherent project has no global results", async () => {
    expect(await global("coherent")).toEqual([]);
  });

  it("with ARG the global test does not run", async () => {
    const r = await validate("inconsistent-cycle", "X");
    expect(r.results.filter((x) => /relations-|statement-forced/.test(x.id))).toEqual([]);
    expect((await validate("inconsistent-cycle")).passed).toBe(false);
  });
});
