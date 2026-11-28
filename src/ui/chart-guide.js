import { button, element } from './noticeboard.js';

export function chartGuide(container, steps, state) {
  const id = `${container.id}-panel`;
  const trigger = button('查看解析', () => {
    if (index < 0) show(0);
    else close();
  });
  trigger.classList.add('chart-guide-trigger');
  trigger.setAttribute('aria-controls', id);
  trigger.setAttribute('aria-expanded', 'false');
  const panel = element('section', '', 'chart-guide-panel');
  panel.id = id;
  panel.hidden = true;
  panel.setAttribute('aria-label', '图表解析');
  const message = element('p');
  const arrow = element('span', '↓', 'chart-guide-arrow');
  arrow.setAttribute('aria-hidden', 'true');
  const words = element('span');
  message.append(arrow, words);
  const previous = button('上一步', () => show(index - 1));
  const next = button('下一步', () => {
    if (index === steps.length - 1) close();
    else show(index + 1);
  });
  const exit = button('关闭解析', close);
  const controls = element('div', '', 'chart-guide-controls');
  controls.append(previous, next, exit);
  panel.append(message, controls);
  container.prepend(trigger);
  container.append(panel);
  let index = -1;
  let highlighted;

  function focusControl(control) {
    control.focus({ preventScroll: true });
    control.scrollIntoView({ block: 'nearest' });
  }

  function update() {
    if (index < 0) return;
    const step = steps[index];
    const target = step.target();
    if (highlighted !== target) {
      highlighted?.classList.remove('chart-guide-target');
      highlighted = target;
      highlighted.classList.add('chart-guide-target');
    }
    const anchor = step.anchor?.() ?? highlighted;
    if (panel.nextElementSibling !== anchor) anchor.before(panel);
    words.textContent = step.text();
    previous.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? '完成解析' : '下一步';
  }

  function show(stepIndex, moveFocus = true) {
    index = stepIndex;
    if (state) state.index = index;
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    update();
    if (moveFocus) {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const motion of arrow.getAnimations()) motion.cancel();
        arrow.animate([{ transform: 'translateY(-4px)', opacity: .2 }, { transform: 'translateY(0)', opacity: 1 }], 230);
      }
      next.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'start' });
    }
  }

  function close(restoreFocus = true) {
    if (index < 0) return;
    highlighted.classList.remove('chart-guide-target');
    highlighted = undefined;
    index = -1;
    if (state) state.index = index;
    panel.hidden = true;
    container.append(panel);
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) focusControl(trigger);
  }

  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  if (state?.index >= 0) show(state.index, false);
  return { update, close: () => close(false) };
}
