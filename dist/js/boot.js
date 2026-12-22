// Motion is opt-in: without JS, or with reduced motion, the page is a calm illustrated scroll.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('fly');
