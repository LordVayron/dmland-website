# DMLand website

**https://getdmland.vercel.app**

The public website for [DMLand](https://github.com/LordVayron/dmland), the free, self-hosted tool that turns Instagram and Facebook comments into DMs.

One illustrated world that you travel down as you scroll. Plain HTML, CSS and JavaScript, no build step.

## Run it

Serve the `dist` folder with any static server:

```bash
npx serve dist
```

## How it is made

- `dist/index.html`: all the content. It reads well without JavaScript.
- `dist/style.css`: layout and colors.
- `dist/js/world.js`: scroll animation with [GSAP](https://gsap.com), ScrollTrigger and [Lenis](https://github.com/darkroomengineering/lenis).
- With reduced motion turned on, the page is a calm illustrated scroll.

Credits for art, fonts and libraries are in [ASSETS.md](ASSETS.md).

Not affiliated with Meta, Instagram, Facebook or ManyChat.
