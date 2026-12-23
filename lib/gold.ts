export type GoldRates = { value:number; automatic?:boolean; rate22?:number; rate21?:number; rate18?:number };

export function perTola(rates:GoldRates, purity:string) {
  const k = parseInt(purity,10);
  if (k === 24) return rates.value;
  if (![22,21,18].includes(k)) return NaN;
  if (rates.automatic === false) {
    return Number(k===22 ? rates.rate22 : k===21 ? rates.rate21 : rates.rate18);
  }
  return Math.round(rates.value*k/24);
}
