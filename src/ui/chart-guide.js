import { button, element } from './noticeboard.js';

export function chartGuide(container, steps) {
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
  const words = element('p');
  const previous = button('上一步', () => show(index - 1));
  const next = button('下一步', () => {
    if (index === steps.length - 1) close();
    else show(index + 1);
  });
  const exit = button('关闭解析', close);
  const controls = element('div', '', 'chart-guide-controls');
  controls.append(previous, next, exit);
  panel.append(words, controls);
  container.append(trigger, panel);
  let index = -1;
  let highlighted;

  function focusControl(control) {
    control.focus({ preventScroll: true });
    control.scrollIntoView({ block: 'nearest' });
  }

  function update() {
    if (index < 0) return;
    const step = steps[index];
    words.textContent = step.text();
    previous.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? '完成解析' : '下一步';
  }

  function show(stepIndex) {
    highlighted?.classList.remove('chart-guide-target');
    index = stepIndex;
    highlighted = steps[index].target();
    highlighted.classList.add('chart-guide-target');
    const anchor = steps[index].anchor?.() ?? highlighted;
    anchor.before(panel);
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    update();
    next.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }

  function close(restoreFocus = true) {
    if (index < 0) return;
    highlighted.classList.remove('chart-guide-target');
    index = -1;
    panel.hidden = true;
    container.append(panel);
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) focusControl(trigger);
  }

  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  return { update, close: () => close(false) };
}
