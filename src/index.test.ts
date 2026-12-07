import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { VeloClient, VeloError } from './index';

const sign = (body: string, secret: string, t: number) => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}`;

test('webhook verify', () => {
  const now = Math.floor(Date.now() / 1000);
  const body = '{"type":"invoice.paid"}';
  assert.equal(VeloClient.webhooks.verify(body, sign(body, 's', now), 's'), true);
  assert.equal(VeloClient.webhooks.verify(body + ' ', sign(body, 's', now), 's'), false);
  assert.equal(VeloClient.webhooks.verify(body, sign(body, 's', now - 3600), 's'), false);
  assert.throws(() => VeloClient.webhooks.construct(body, 'nope', 's'));
});

test('client sends bearer key and surfaces errors', async () => {
  const calls: [string, RequestInit][] = [];
  const fake = (async (url: string, init: RequestInit) => {
    calls.push([url, init]);
    return new Response(JSON.stringify({ message: ['amount_usdc: bad'] }), { status: 400 });
  }) as unknown as typeof fetch;
  const c = new VeloClient({ apiKey: 'sk_test_x', baseUrl: 'http://api/', fetch: fake });
  await assert.rejects(c.invoices.create({ amount_usdc: 'x' }), (e: VeloError) => e.status === 400 && e.message === 'amount_usdc: bad');
  assert.equal(calls[0][0], 'http://api/invoices');
  assert.equal((calls[0][1].headers as Record<string, string>).authorization, 'Bearer sk_test_x');
  assert.throws(() => new VeloClient({ apiKey: 'pk_x' }));
});
