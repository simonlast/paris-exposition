// Unpacks a deflate stream (RFC 1951) in one go, for small blocks that come by the thousand.
// Built into src/marquetry/inflate.ts by `node tools/makeInflate.mjs`.
typedef unsigned char u8;
typedef unsigned short u16;
typedef unsigned int u32;
typedef unsigned long long u64;

// So many bits are looked up at once. Longer codes go on in a table behind that.
#define LONG 11
#define FAR 9
// An entry holds: extra bits or bits of the next table << 24, value << 8, kind << 5, length.
// Kinds: 0 a byte, 1 a length or distance, 2 the end, 3 a further table, 7 no such code.
static u32 litTable[(1 << LONG) + 2048], farTable[(1 << FAR) + 1024];
static const u16 lengthBase[29] = {3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27,
  31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258};
static const u8 lengthMore[29] = {0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4,
  4, 4, 5, 5, 5, 5, 0};
static const u16 farBase[30] = {1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385,
  513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577};
static const u8 order[19] = {16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15};
#define NONE (7u << 5 | 1)

static u32 entryOf(int what, int symbol) {
  if (what == 2) return (u32)symbol << 8;
  if (what == 1) {
    if (symbol >= 30) return NONE;
    u32 more = symbol < 4 ? 0 : (symbol >> 1) - 1;
    return more << 24 | (u32)farBase[symbol] << 8 | 1 << 5;
  }
  if (symbol < 256) return (u32)symbol << 8;
  if (symbol == 256) return 2 << 5;
  if (symbol > 285) return NONE;
  return (u32)lengthMore[symbol - 257] << 24 | (u32)lengthBase[symbol - 257] << 8 | 1 << 5;
}
static u32 turned(u32 code, int bits) {
  u32 out = 0;
  while (bits--) {
    out = out << 1 | (code & 1);
    code >>= 1;
  }
  return out;
}
// `what`: 0 bytes and lengths, 1 distances, 2 the lengths of codes. Returns 0 if they make no code.
static int build(u32 *table, int wide, int room, const u8 *lengths, int many, int what) {
  u32 count[16] = {0}, next[16];
  for (int i = 0; i < many; i++) count[lengths[i]]++;
  count[0] = 0;
  u32 code = 0;
  int left = 1;
  for (int b = 1; b < 16; b++) {
    left = 2 * left - (int)count[b];
    if (left < 0) return 0;
    code = (code + count[b - 1]) << 1;
    next[b] = code;
  }
  // A code with gaps is only allowed as one single code, for distances.
  for (int i = 0; i < 1 << wide; i++) table[i] = NONE;
  int end = 1 << wide, most = 15;
  while (most && !count[most]) most--;
  for (int i = 0; i < many; i++) {
    int bits = lengths[i];
    if (!bits) continue;
    u32 entry = entryOf(what, i), at = turned(next[bits]++, bits);
    if (bits <= wide) {
      for (u32 k = at; k < 1u << wide; k += 1u << bits) table[k] = entry | bits;
      continue;
    }
    u32 head = at & ((1u << wide) - 1);
    if ((table[head] >> 5 & 7) != 3) {
      int more = most - wide;
      if (end + (1 << more) > room) return 0;
      for (int k = 0; k < 1 << more; k++) table[end + k] = NONE;
      table[head] = (u32)more << 24 | (u32)end << 8 | 3 << 5 | wide;
      end += 1 << more;
    }
    u32 sub = table[head] >> 8 & 0xffff;
    int more = table[head] >> 24;
    for (u32 k = at >> wide; k < 1u << more; k += 1u << (bits - wide))
      table[sub + k] = entry | (bits - wide);
  }
  return 1;
}

#define FILL                                                                                       \
  if (from + 8 <= end) {                                                                           \
    hold |= *(const u64 *)from << has;                                                             \
    from += (63 - has) >> 3;                                                                       \
    has |= 56;                                                                                     \
  } else                                                                                           \
    while (has <= 56) {                                                                            \
      if (from < end) hold |= (u64)*from << has;                                                   \
      else if (++past > 8) return -1;                                                              \
      from++;                                                                                      \
      has += 8;                                                                                    \
    }
#define TAKE(n) (hold >>= (n), has -= (n))

/**
 * Returns how many bytes it wrote, or -1. `room` is what they may take, and behind it 16 more
 * bytes have to be free.
 */
__attribute__((export_name("inflate"))) int inflate(const u8 *from, int size, u8 *to, int room) {
  const u8 *end = from + size, *start = to, *full = to + room;
  u64 hold = 0;
  int has = 0, past = 0, last = 0;
  u8 lengths[320];
  while (!last) {
    FILL
    last = hold & 1;
    int kind = hold >> 1 & 3;
    TAKE(3);
    if (kind == 0) {
      TAKE(has & 7);
      FILL
      u32 many = hold & 0xffff;
      if ((many ^ 0xffff) != (hold >> 16 & 0xffff)) return -1;
      TAKE(32);
      // What was taken in already goes back.
      from -= has >> 3;
      past = 0;
      hold = 0;
      has = 0;
      if (from + many > end || to + many > full) return -1;
      __builtin_memcpy(to, from, many);
      from += many;
      to += many;
      continue;
    }
    if (kind == 3) return -1;
    if (kind == 1) {
      for (int i = 0; i < 288; i++) lengths[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
      if (!build(litTable, LONG, (1 << LONG) + 2048, lengths, 288, 0)) return -1;
      for (int i = 0; i < 32; i++) lengths[i] = 5;
      if (!build(farTable, FAR, (1 << FAR) + 1024, lengths, 32, 1)) return -1;
    } else {
      int lits = (hold & 31) + 257, fars = (hold >> 5 & 31) + 1, codes = (hold >> 10 & 15) + 4;
      TAKE(14);
      if (lits > 286) return -1;
      for (int i = 0; i < 19; i++) lengths[i] = 0;
      for (int i = 0; i < codes; i++) {
        FILL
        lengths[order[i]] = hold & 7;
        TAKE(3);
      }
      if (!build(farTable, 7, 128, lengths, 19, 2)) return -1;
      for (int i = 0; i < lits + fars;) {
        FILL
        u32 one = farTable[hold & 127];
        if ((one >> 5 & 7) == 7) return -1;
        TAKE(one & 31);
        int symbol = one >> 8 & 31, times = 1, again = symbol;
        if (symbol == 16) {
          if (!i) return -1;
          again = lengths[i - 1];
          times = 3 + (hold & 3);
          TAKE(2);
        } else if (symbol == 17) {
          again = 0;
          times = 3 + (hold & 7);
          TAKE(3);
        } else if (symbol == 18) {
          again = 0;
          times = 11 + (hold & 127);
          TAKE(7);
        }
        if (i + times > lits + fars) return -1;
        while (times--) lengths[i++] = again;
      }
      if (!build(farTable, FAR, (1 << FAR) + 1024, lengths + lits, fars, 1)) return -1;
      if (!build(litTable, LONG, (1 << LONG) + 2048, lengths, lits, 0)) return -1;
    }
    for (;;) {
      FILL
      u32 one = litTable[hold & ((1 << LONG) - 1)];
      // Up to three bytes fit into what is held.
      for (int k = 0; k < 2 && !(one & 7 << 5); k++) {
        if (to >= full) return -1;
        *to++ = one >> 8;
        TAKE(one & 31);
        one = litTable[hold & ((1 << LONG) - 1)];
      }
      if ((one >> 5 & 7) == 3) {
        TAKE(LONG);
        one = litTable[(one >> 8 & 0xffff) + (hold & ((1u << (one >> 24)) - 1))];
      }
      TAKE(one & 31);
      int sort = one >> 5 & 7;
      if (sort == 0) {
        if (to >= full) return -1;
        *to++ = one >> 8;
        continue;
      }
      if (sort == 2) break;
      if (sort != 1) return -1;
      int more = one >> 24, many = (one >> 8 & 0xffff) + (hold & ((1u << more) - 1));
      TAKE(more);
      FILL
      one = farTable[hold & ((1 << FAR) - 1)];
      if ((one >> 5 & 7) == 3) {
        TAKE(FAR);
        one = farTable[(one >> 8 & 0xffff) + (hold & ((1u << (one >> 24)) - 1))];
      }
      if ((one >> 5 & 7) != 1) return -1;
      TAKE(one & 31);
      more = one >> 24;
      int back = (one >> 8 & 0xffff) + (hold & ((1u << more) - 1));
      TAKE(more);
      if (back > to - start || to + many > full) return -1;
      const u8 *what = to - back;
      u8 *stop = to + many;
      if (back >= 8)
        do {
          *(u64 *)to = *(const u64 *)what;
          to += 8;
          what += 8;
        } while (to < stop);
      else
        do *to++ = *what++;
        while (to < stop);
      to = stop;
    }
  }
  // What it read beyond the end was made up, and must not have been used.
  return past * 8 > has ? -1 : to - start;
}
