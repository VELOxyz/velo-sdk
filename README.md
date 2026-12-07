# @velo/pay

TypeScript SDK for [Velo](https://github.com/daniel6yi8-gif/velo-core): create USDC invoices on Stellar and verify Velo webhooks. Zero runtime dependencies, Node 18+.

Velo is split into three repos:

| Repo | What |
|---|---|
| [velo-core](https://github.com/daniel6yi8-gif/velo-core) | API (NestJS), Horizon reconciler (Rust), Postgres schema |
| [velo-dashboard](https://github.com/daniel6yi8-gif/velo-dashboard) | Merchant dashboard + hosted checkout (`/pay/:id`), Next.js |
| [velo-sdk](https://github.com/daniel6yi8-gif/velo-sdk) | `@velo/pay`: create invoices, verify webhooks |

## Use

```ts
import { VeloClient } from '@velo/pay';
const velo = new VeloClient({ apiKey: process.env.VELO_KEY!, baseUrl: 'https://api.example.com' });
const inv = await velo.invoices.create({ amount_usdc: '12.50', description: 'Order #42' });
// redirect the payer to inv.payment_url
const event = VeloClient.webhooks.construct(rawBody, req.headers['x-velo-signature'], process.env.VELO_WHSEC!);
```

Webhooks are signed `x-velo-signature: t=<unix>,v1=<hmac-sha256("t.body")>`; `construct` checks the signature and timestamp tolerance before parsing.

Not published to npm yet: install from git, or `npm run build` and link.

## Develop

```bash
npm ci && npm test
```

MIT licensed.
