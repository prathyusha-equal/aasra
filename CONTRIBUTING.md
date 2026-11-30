# Contributing

1. `npm install`, then `npm run dev`.
2. Keep logic in `domain/` pure and covered by tests in `tests/`.
3. Talk to the outside world only through the ports in `assistant/ports.ts`.
4. Run `npm run check` and `npm run format` before opening a pull request. CI runs the same checks.
