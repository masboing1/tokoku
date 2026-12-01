const EVENT_TYPES = ['click', 'input', 'change', 'keydown', 'keyup', 'submit', 'focus', 'blur'];

export function actionAttributes(type, actions, key = null) {
  const serializedActions = JSON.stringify(actions)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  const keyAttribute = key ? ` data-action-key="${key}"` : '';

  return `data-action-${type}="${serializedActions}"${keyAttribute}`;
}

export function registerActionDispatcher(actions) {
  EVENT_TYPES.forEach((type) => {
    document.addEventListener(type, (event) => {
      const element = event.target.closest?.(`[data-action-${type}]`);
      if (!element) {
        return;
      }

      if (element.dataset.actionKey && element.dataset.actionKey !== event.key) {
        return;
      }

      let calls;
      try {
        calls = JSON.parse(element.dataset[`action${type[0].toUpperCase()}${type.slice(1)}`]);
      } catch (error) {
        console.error(`Aksi ${type} tidak valid.`, error);
        return;
      }

      if (type === 'submit') {
        event.preventDefault();
      }

      calls.forEach(([name, args]) => {
        const handler = actions[name];
        if (typeof handler !== 'function') {
          console.error(`Handler aksi "${name}" tidak ditemukan.`);
          return;
        }

        handler(...args.map((argument) => argument === '@element' ? element : argument));
      });
    }, type === 'focus' || type === 'blur');
  });
}
