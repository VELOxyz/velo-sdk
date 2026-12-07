# Contributing

Velo is split across [velo-core](https://github.com/daniel6yi8-gif/velo-core), [velo-dashboard](https://github.com/daniel6yi8-gif/velo-dashboard) and [velo-sdk](https://github.com/daniel6yi8-gif/velo-sdk). The general rules (picking issues, PR checklist, money-code tests) are in [velo-core's CONTRIBUTING.md](https://github.com/daniel6yi8-gif/velo-core/blob/main/CONTRIBUTING.md).

1. Pick an open issue here, comment that you want it, and wait to be assigned.
2. One issue per PR, reference it (`Closes #N`), keep CI green.

## Set up

```bash
npm ci && npm test             # what CI runs
```
Zero runtime dependencies is a feature: adding one needs a very good reason.

Security issues: don't open a public issue. Use **Security → Report a vulnerability** on this repo.
