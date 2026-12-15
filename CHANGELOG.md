# Changelog

## 0.2.1 - 2026-12-15

Fixes new themes made with `create-agramlabs-theme` 0.2.0, which could not build their styles.

### Fixed

- Themes made with `create-agramlabs-theme` 0.2.0 were missing the grid stylesheet, so `npm run build` failed and the theme had no working CSS. If you made a theme with 0.2.0, create it again with 0.2.1.

## 0.2.0 - 2026-12-15

The theme now supports PHP 8.5 and WordPress 7.2, and requires at least PHP 8.3 and WordPress 7.0. The FAQ, slider, testimonials, card grid and contact blocks now show their starter content on the live site as soon as they are inserted.

### Added

- Automatic checks on every pull request: PHP syntax and compatibility on PHP 8.3, 8.4 and 8.5, plus the asset build and linting.
- `composer lint:php` and `composer compat` commands for checking PHP locally.

### Changed

- Requires WordPress 7.0 or newer and PHP 8.3 or newer. Tested up to WordPress 7.2.
- Asset development now needs Node 22.13 or newer.
- Updated the build tools (Vite 8, ESLint 10, Swiper 14 and others) to current versions.

### Fixed

- Custom blocks that were inserted but not edited rendered empty on the live site.
- Theme settings no longer throw an error when a setting receives an unexpected value.
- Themes made with `create-agramlabs-theme` listed outdated WordPress and PHP requirements in `style.css`.

## 1.0.0 - Planned

- Add reusable patterns for image/text split, logo strip, and stats sections.
- Add editable custom blocks for FAQ accordion, Swiper slider, testimonials, card grid, and contact/form section.
- Use `#1fc69d` as the boilerplate accent color.
- Prepare branch flow with `main`, `develop`, `feature/*`, and `release/v1.0.0`.

## 0.1.0

- Initial starter theme foundation.
- Gutenberg block theme structure.
- SCSS and JavaScript build tooling.
- Bootstrap-compatible grid.
- Swiper slider foundation.
- Native IntersectionObserver appear animations.
- Customizer, menu, drawer, sidebar, SEO, SVG, WooCommerce, and PHP fallback foundations.
