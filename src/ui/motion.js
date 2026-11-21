import { SHIP } from '../simulation/trade.js';

export function moveParcels(parcels) {
  return parcels.map((parcel, index) => {
    const direction = index === 0 ? 1 : -1;
    return parcel.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: `translateX(${-direction * 12}px) translateY(3px) scale(1.08, .91)`, offset: .25 },
      { transform: `translateX(${direction * 48}px) translateY(-18px) rotate(${direction * 7}deg)`, offset: .63 },
      { transform: `translateX(${direction * 41}px) translateY(4px) rotate(${-direction * 4}deg) scale(1.1, .93)`, offset: .85 },
      { transform: `translateX(${direction * 38}px)` },
    ], { duration: 470 + index * 65, easing: 'ease-in-out', fill: 'forwards' });
  });
}

export function reactToTrade(parcels, merchant, coins, payouts, move) {
  const surprise = move !== SHIP;
  const opening = parcels.map((parcel, index) => parcel.querySelector('.item').animate([
    { transform: 'translateY(12px) scale(.65)', opacity: .5 },
    { transform: 'translateY(-14px) scale(1.09)', opacity: 1, offset: .62 },
    { transform: 'none', opacity: 1 },
  ], { duration: 340, delay: index * 35, easing: 'ease-out' }));

  const reaction = merchant.animate([
    { transform: 'none' },
    { transform: surprise ? 'translateY(-12px) rotate(7deg) scale(1.03)' :
      'translateY(5px) rotate(-3deg) scale(1.025, .975)', offset: .28 },
    { transform: 'rotate(-2deg)', offset: .67 },
    { transform: 'none' },
  ], { duration: 410, easing: 'ease-out' });

  const glints = [...coins].map((coin, index) => {
    const spread = (index - 1) * 32;
    return coin.animate([
      { transform: 'translateY(10px) scale(.65)', opacity: 0 },
      { transform: `translate(${spread}px, -16px) rotate(${spread}deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${spread * 1.65}px, -50px) rotate(${spread * 2}deg) scale(.7)`, opacity: 0 },
    ], { duration: 580, delay: 50 + index * 42, easing: 'ease-out' });
  });
  const balances = [...payouts].map((payout, index) => payout.animate([
    { transform: 'translateY(14px) scale(.7)', opacity: 0 },
    { transform: 'translateY(-7px) scale(1.1)', opacity: 1, offset: .34 },
    { transform: 'translateY(-19px) scale(1)', opacity: 1, offset: .74 },
    { transform: 'translateY(-28px) scale(.95)', opacity: 0 },
  ], { duration: 760, delay: 80 + index * 45, easing: 'ease-out' }));
  return [...opening, reaction, ...glints, ...balances];
}
