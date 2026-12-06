# `.github` — Organization Profile & Visual System

This repository powers the GitHub Organization homepage for **[`antigravity-plugins`](https://github.com/antigravity-plugins)**.

## Repository Layout

- [`profile/README.md`](profile/README.md) — Flagship English organization showcase rendered at `https://github.com/antigravity-plugins`
- [`profile/README.zh-CN.md`](profile/README.zh-CN.md) — Simplified Chinese organization showcase (`简体中文版本`)
- [`assets/`](assets/) — Adaptive Light/Dark SVG visual system (`org-hero`, `cta-star`, `cta-web`, `skills-plugins-map`, `card-memory`, `card-monitor`, `card-cua`, `card-github`), vector brand mark (`org-brand.svg`), and `512×512` avatar PNG (`org-avatar-512.png`)
- [`test/integrity.test.mjs`](test/integrity.test.mjs) — Automated privacy, XML/SVG, PNG IHDR (`512×512`), and asset link integrity tests

## Verification

```bash
node --test test/integrity.test.mjs
```

## Maintainers

Maintained by **[Nodifferentiable](https://github.com/Nodifferentiable)** and **[huxin-li](https://github.com/huxin-li)**.
