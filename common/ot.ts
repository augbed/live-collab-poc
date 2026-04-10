// We will use operational transform to enable live collaboration while editing a text document.
// transformOp transforms a single op against one other op, as if that other op had already been applied.
// The caller is responsible for applying transformOp repeatedly across all concurrent ops.

export type TextOp =
  | { type: "insert"; pos: number; text: string }
  | { type: "delete"; pos: number; len: number };

// applyOp applies a single op to a document.
export function applyOp(document: string, op: TextOp): string {
  if (op.type === "insert") {
    return document.slice(0, op.pos) + op.text + document.slice(op.pos);
  }

  return document.slice(0, op.pos) + document.slice(op.pos + op.len);
}

// applyOps applies ops in sequence to a document.
export function applyOps(document: string, ops: TextOp[]): string {
  return ops.reduce((d, op) => applyOp(d, op), document);
}

// transformOp applies the op transformation as if other has already been applied.
// priority resolves the tie when both ops insert at the same position.
export function transformOp(
  op: TextOp,
  other: TextOp,
  priority = false,
): TextOp {
  if (other.type === "insert") {
    const otherLen = other.text.length;

    if (op.type === "insert") {
      // If other inserted before op, or at the same position without priority,
      // shift op right by other's length.
      if (other.pos < op.pos || (other.pos === op.pos && !priority)) {
        return { ...op, pos: op.pos + otherLen };
      }

      return op;
    }

    // op is delete
    //
    // other inserted at or before op.pos, shift op right to account for the insertion.
    if (other.pos <= op.pos) return { ...op, pos: op.pos + otherLen };

    // other inserted inside op's delete range, extend the delete length to cover the new chars.
    if (other.pos < op.pos + op.len) return { ...op, len: op.len + otherLen };

    // other is after op's delete range, op is unaffected.
    return op;
  }

  // other is delete
  const otherEnd = other.pos + other.len;

  if (op.type === "insert") {
    // op is before the deletion, no effect
    if (op.pos <= other.pos) return op;

    // op is after the deleted range, shift left to account for deletion
    if (op.pos >= otherEnd) return { ...op, pos: op.pos - other.len };

    // op is within the deleted range, delete wins, inserted text is discarded
    return { type: "insert", pos: other.pos, text: "" };
  }

  // both are delete
  const opEnd = op.pos + op.len;

  if (otherEnd <= op.pos) {
    // other deleted before op, shift op deletion to account for other
    return { ...op, pos: op.pos - other.len };
  }
  if (other.pos >= opEnd) {
    // other is after op's delete range, op is unaffected
    return op;
  }

  // deletes overlap, trim the overlapping chars from op since other already deleted them
  const overlapLen = Math.min(opEnd, otherEnd) - Math.max(op.pos, other.pos);
  const shift =
    other.pos < op.pos ? Math.min(other.len, op.pos - other.pos) : 0;
  return { type: "delete", pos: op.pos - shift, len: op.len - overlapLen };
}

// makeOps will find delete/insert ops that will convert old to new
export function makeOps(oldContent: string, newContent: string): TextOp[] {
  const res: TextOp[] = [];

  // find common prefix
  let prefix = 0;
  const minLen = Math.min(oldContent.length, newContent.length);
  while (prefix < minLen && oldContent[prefix] === newContent[prefix]) prefix++;

  // find common suffix length
  let oldEnd = oldContent.length,
    newEnd = newContent.length;
  while (
    oldEnd > prefix &&
    newEnd > prefix &&
    oldContent[oldEnd - 1] === newContent[newEnd - 1]
  ) {
    oldEnd--;
    newEnd--;
  }

  // deletes must be first so inserts are after the deletions
  if (oldEnd - prefix > 0)
    res.push({ type: "delete", pos: prefix, len: oldEnd - prefix });
  if (newEnd - prefix > 0)
    res.push({
      type: "insert",
      pos: prefix,
      text: newContent.slice(prefix, newEnd),
    });
  return res;
}
