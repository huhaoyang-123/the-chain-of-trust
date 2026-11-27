const entrance = {
  stranger: { enter: 'translateX(22px)', pose: 'rotate(-2deg)' },
  basket: { enter: 'translateX(27px)', pose: 'translateY(3px) rotate(-2deg)' },
  cart: { enter: 'translateX(44px)', pose: 'translateX(-6px) rotate(-3deg)' },
  fisher: { enter: 'translateX(14px)', pose: 'rotate(1.5deg)' },
  healer: { enter: 'translateX(28px)', pose: 'translateY(-3px) rotate(1deg)' },
  flower: { enter: 'translateX(20px)', pose: 'translateX(-2px) rotate(-1deg)' },
  grinder: { enter: 'translateX(32px)', pose: 'translateY(-3px) rotate(1.5deg)' },
  water: { enter: 'translateX(34px)', pose: 'translateY(2px) rotate(-1deg)' },
};

export function markTradeChoice(group, selected) {
  for (const button of group.querySelectorAll('button')) {
    button.toggleAttribute('data-chosen', button === selected);
    if (selected) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  }
}

export const formatWalletDelta = value => `本笔 ${value > 0 ? '+' : ''}${String(value).replace('-', '−')}`;

export function merchantArrival(merchant, id) {
  const { enter, pose } = entrance[id];
  return merchant.animate([
    { transform: enter, opacity: 0 },
    { transform: pose, opacity: 1, offset: .72 },
    { transform: 'none', opacity: 1 },
  ], { duration: 520, easing: 'ease-out' });
}

export function uncoverParcels(covers) {
  return covers.map((cover, index) => {
    const side = index === 0 ? -1 : 1;
    return cover.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translateY(-11px) rotate(${side * 8}deg)`, opacity: 1, offset: .37 },
      { transform: `translate(${side * 27}px, -25px) rotate(${side * 20}deg)`, opacity: 0 },
    ], { duration: 465, easing: 'ease-in-out', fill: 'forwards' });
  });
}

export function merchantResponse(merchant, id, playerShipped) {
  const turnsAway = id === 'stranger' || id === 'healer';
  if (turnsAway) {
    return merchant.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'rotate(2deg)', opacity: 1, offset: .29 },
      { transform: 'translateX(6%) scaleX(-1)', opacity: .82, offset: .36 },
      { transform: 'translateX(28%) scaleX(-1)', opacity: 0 },
    ], { duration: 680, easing: 'ease-in-out', fill: 'forwards' });
  }
  return merchant.animate([
    { transform: 'none' },
    { transform: playerShipped ? 'translateX(-5px) rotate(-2deg)' : 'translateX(5px) rotate(1deg)', offset: .30 },
    { transform: 'none' },
  ], { duration: 390, easing: 'ease-in-out' });
}
