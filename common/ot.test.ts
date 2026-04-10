import { describe, it, expect } from "vitest";
import { applyOp, applyOps, transformOp, makeOps, TextOp } from "./ot";

describe("applyOp", () => {
  it("inserts at the start", () => {
    expect(applyOp("world", { type: "insert", pos: 0, text: "hello " })).toBe(
      "hello world",
    );
  });

  it("inserts at the end", () => {
    expect(applyOp("hello", { type: "insert", pos: 5, text: " world" })).toBe(
      "hello world",
    );
  });

  it("inserts in the middle", () => {
    expect(applyOp("helloworld", { type: "insert", pos: 5, text: " " })).toBe(
      "hello world",
    );
  });

  it("inserts into empty string", () => {
    expect(applyOp("", { type: "insert", pos: 0, text: "hi" })).toBe("hi");
  });

  it("deletes from the start", () => {
    expect(applyOp("hello world", { type: "delete", pos: 0, len: 6 })).toBe(
      "world",
    );
  });

  it("deletes from the end", () => {
    expect(applyOp("hello world", { type: "delete", pos: 5, len: 6 })).toBe(
      "hello",
    );
  });

  it("deletes from the middle", () => {
    expect(applyOp("hello world", { type: "delete", pos: 5, len: 1 })).toBe(
      "helloworld",
    );
  });

  it("deletes the whole string", () => {
    expect(applyOp("hello", { type: "delete", pos: 0, len: 5 })).toBe("");
  });
});

describe("makeOps", () => {
  function roundtrip(oldContent: string, newContent: string) {
    const ops = makeOps(oldContent, newContent);
    expect(applyOps(oldContent, ops)).toBe(newContent);
  }

  it("produces no ops for identical strings", () => {
    expect(makeOps("hello", "hello")).toHaveLength(0);
  });

  it("handles empty → non-empty", () => roundtrip("", "hello"));
  it("handles non-empty → empty", () => roundtrip("hello", ""));
  it("handles insert at start", () => roundtrip("world", "hello world"));
  it("handles insert at end", () => roundtrip("hello", "hello world"));
  it("handles insert in middle", () => roundtrip("helloworld", "hello world"));
  it("handles delete from start", () => roundtrip("hello world", "world"));
  it("handles delete from end", () => roundtrip("hello world", "hello"));
  it("handles delete from middle", () =>
    roundtrip("hello world", "helloworld"));
  it("handles replace in middle", () =>
    roundtrip("hello world", "hello there"));
  it("handles full replacement", () => roundtrip("abc", "xyz"));
  it("handles single character insert", () => roundtrip("ac", "abc"));
  it("handles single character delete", () => roundtrip("abc", "ac"));

  it("replace produces delete then insert", () => {
    const ops = makeOps("hello world", "hello there");
    expect(ops).toHaveLength(2);
    expect(ops[0].type).toBe("delete");
    expect(ops[1].type).toBe("insert");
  });
});

function assertConverges(doc: string, op1: TextOp, op2: TextOp): string {
  const op1p = transformOp(op1, op2, true);
  const op2p = transformOp(op2, op1, false);
  const lhs = applyOp(applyOp(doc, op2), op1p);
  const rhs = applyOp(applyOp(doc, op1), op2p);
  expect(lhs).toBe(rhs);
  return lhs;
}

describe("transformOp", () => {
  it("two inserts at different positions converge", () => {
    const result = assertConverges(
      "ac",
      { type: "insert", pos: 1, text: "b" },
      { type: "insert", pos: 2, text: "d" },
    );
    expect(result).toBe("abcd");
  });

  it("two inserts at the same position: priority wins", () => {
    const doc = "ac";
    const op1: TextOp = { type: "insert", pos: 1, text: "X" };
    const op2: TextOp = { type: "insert", pos: 1, text: "Y" };
    const op1p = transformOp(op1, op2, true);
    const op2p = transformOp(op2, op1, false);
    const lhs = applyOp(applyOp(doc, op1), op2p);
    const rhs = applyOp(applyOp(doc, op2), op1p);
    expect(lhs).toBe(rhs);
    expect(lhs).toBe("aXYc"); // op1 goes first
  });

  it("both delete the same range", () => {
    const result = assertConverges(
      "hello",
      { type: "delete", pos: 2, len: 3 },
      { type: "delete", pos: 2, len: 3 },
    );
    expect(result).toBe("he");
  });

  it("overlapping deletes converge", () => {
    assertConverges(
      "abcde",
      { type: "delete", pos: 0, len: 3 },
      { type: "delete", pos: 2, len: 3 },
    );
  });

  it("delete vs retain (no-op) converge", () => {
    const result = assertConverges(
      "hello",
      { type: "delete", pos: 0, len: 5 },
      { type: "delete", pos: 0, len: 0 },
    );
    expect(result).toBe("");
  });

  it("insert vs delete at non-overlapping positions", () => {
    assertConverges(
      "hello",
      { type: "insert", pos: 5, text: "!" },
      { type: "delete", pos: 0, len: 5 },
    );
  });

  it("insert inside deleted range, delete wins (insert becomes no-op)", () => {
    const result = assertConverges(
      "hello",
      { type: "insert", pos: 3, text: "X" },
      { type: "delete", pos: 2, len: 3 },
    );
    expect(result).toBe("he");
  });

  it("insert before delete shifts delete position", () => {
    const doc = "abcde";
    const ins: TextOp = { type: "insert", pos: 1, text: "XX" };
    const del: TextOp = { type: "delete", pos: 3, len: 2 };
    assertConverges(doc, ins, del);
  });

  it("insert inside delete range, delete wins, both paths converge", () => {
    const doc = "abcde";
    const del: TextOp = { type: "delete", pos: 1, len: 3 };
    const ins: TextOp = { type: "insert", pos: 2, text: "XX" };
    const result = assertConverges(doc, del, ins);
    expect(result).toBe("ae");
  });

  it("non-overlapping edits on longer text converge", () => {
    const doc = "the quick brown fox";
    const [op1] = makeOps(doc, "THE quick brown fox");
    const [op2] = makeOps(doc, "the quick brown FOX");
    assertConverges(doc, op1, op2);
  });
});

describe("makeOps + transformOp together", () => {
  it("simulates two clients editing concurrently and converging", () => {
    const doc = "hello world";

    const opA: TextOp = { type: "insert", pos: 11, text: "!" };
    const opB: TextOp = { type: "insert", pos: 0, text: ">>> " };

    const afterA = applyOp(doc, opA);
    const result1 = applyOp(afterA, transformOp(opB, opA, false));

    const afterB = applyOp(doc, opB);
    const result2 = applyOp(afterB, transformOp(opA, opB, true));

    expect(result1).toBe(result2);
    expect(result1).toBe(">>> hello world!");
  });

  it("client buffer: buffered op is correctly transformed when server op arrives", () => {
    const doc = "abcde";

    const op1: TextOp = { type: "insert", pos: 5, text: "!" };
    const op2: TextOp = { type: "insert", pos: 5, text: "?" };

    const opS: TextOp = { type: "insert", pos: 0, text: ">> " };

    const op1Prime = transformOp(op1, opS, true);
    let serverForBuffer = transformOp(opS, op1, false);
    const op2Prime = transformOp(op2, serverForBuffer, true);

    const local = applyOp(applyOp(applyOp(doc, op1), op2), serverForBuffer);
    const server = applyOp(applyOp(applyOp(doc, opS), op1Prime), op2Prime);

    expect(local).toBe(server);
  });
});
