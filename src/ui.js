export function initUI(placement) {
  const items = document.querySelectorAll('.brick-item');
  items.forEach((el) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const type = el.dataset.brick;
      placement.startPlacement(type);
    });
  });
}
