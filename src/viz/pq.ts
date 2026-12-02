import type { Rec } from "./core";

/** Indexed binary min-heap that counts its comparisons in `rec` under `counter`. */
export class PQ {
  private h: { id: string; key: number }[] = [];
  private pos = new Map<string, number>();
  constructor(private rec: Rec, private counter = "pq") {}

  get size() { return this.h.length; }
  has(id: string) { return this.pos.has(id); }
  key(id: string) { return this.h[this.pos.get(id)!].key; }
  /** Contents sorted by key (for display only, not counted). */
  sorted() { return [...this.h].sort((a, b) => a.key - b.key || (a.id < b.id ? -1 : 1)); }

  insert(id: string, key: number) {
    this.h.push({ id, key });
    this.pos.set(id, this.h.length - 1);
    this.up(this.h.length - 1);
  }
  extractMin() {
    const top = this.h[0];
    const last = this.h.pop()!;
    this.pos.delete(top.id);
    if (this.h.length) {
      this.h[0] = last;
      this.pos.set(last.id, 0);
      this.down(0);
    }
    return top;
  }
  decreaseKey(id: string, key: number) {
    const i = this.pos.get(id)!;
    this.h[i].key = key;
    this.up(i);
  }

  private less(i: number, j: number) {
    this.rec.count(this.counter);
    const a = this.h[i], b = this.h[j];
    return a.key < b.key || (a.key === b.key && a.id < b.id);
  }
  private swap(i: number, j: number) {
    [this.h[i], this.h[j]] = [this.h[j], this.h[i]];
    this.pos.set(this.h[i].id, i);
    this.pos.set(this.h[j].id, j);
  }
  private up(i: number) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      this.swap(i, p);
      i = p;
    }
  }
  private down(i: number) {
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < this.h.length && this.less(l, m)) m = l;
      if (r < this.h.length && this.less(r, m)) m = r;
      if (m === i) return;
      this.swap(i, m);
      i = m;
    }
  }
}
