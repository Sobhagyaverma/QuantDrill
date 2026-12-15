const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// One question per topic in turn, so large topics don't crowd out small ones.
export function sample(piles, count) {
  const shuffled = shuffle(piles.map((p) => shuffle([...p])));
  const out = [];
  while (out.length < count && shuffled.some((p) => p.length)) {
    for (const p of shuffled) if (p.length && out.length < count) out.push(p.pop());
  }
  return shuffle(out);
}
