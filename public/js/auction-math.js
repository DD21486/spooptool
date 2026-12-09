// Auction House prices. The buyer pays the listed price.
// The house keeps 5%. The lowest price is the item's value plus that cut,
// so the seller still receives at least the item's value.
// The highest price is 999,000,000 gold, the most a player can hold.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AuctionMath = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MAX = 999000000;
  const CUT = 0.05;

  function cut(price) {
    return Math.ceil(Number(price) * CUT);
  }

  function minPrice(base) {
    const value = Math.max(1, Math.round(Number(base) || 0));
    let price = Math.max(value, Math.ceil(value / (1 - CUT)));
    if (price > MAX) price = MAX;
    let guard = 0;
    while (price < MAX && price - cut(price) < value && guard < 8) {
      price += 1;
      guard += 1;
    }
    return price;
  }

  function parseGold(value) {
    if (typeof value === 'number') {
      if (!Number.isSafeInteger(value) || value < 0) return NaN;
      return value;
    }
    const raw = String(value == null ? '' : value).replace(/[,\s_]/g, '');
    if (!/^\d{1,12}$/.test(raw)) return NaN;
    const n = Number(raw);
    return Number.isSafeInteger(n) ? n : NaN;
  }

  function quote(price, base) {
    const value = Math.max(1, Math.round(Number(base) || 0));
    const min = minPrice(value);
    const ask = parseGold(price);
    if (!Number.isInteger(ask)) return { ok: false, error: 'Enter a gold price.' };
    if (ask < min) return { ok: false, error: 'The minimum is ' + min.toLocaleString('en-US') + ' gold.' };
    if (ask > MAX) return { ok: false, error: 'The maximum is 999,000,000 gold.' };
    const house = cut(ask);
    const payout = ask - house;
    if (payout < value) return { ok: false, error: 'That price pays less than the item is worth.' };
    return { ok: true, price: ask, cut: house, payout: payout, min: min, base: value };
  }

  return { MAX: MAX, CUT: CUT, cut: cut, minPrice: minPrice, parseGold: parseGold, quote: quote };
});
