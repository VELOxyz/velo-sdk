import { createHmac, timingSafeEqual } from 'crypto';

export type InvoiceStatus = 'pending' | 'paid' | 'expired' | 'cancelled';
export interface Invoice {
  id: string; description: string; amount_usdc: string; fee_usdc: string; gross_usdc: string; net_usdc: string;
  ref: string; status: InvoiceStatus; expires_at: string; paid_at: string | null; tx_hash: string | null; created_at: string;
  payment_url?: string;
}
export interface VeloClientConfig { apiKey: string; baseUrl?: string; fetch?: typeof fetch }
export interface WebhookEvent { id: string; type: 'invoice.paid'; created: number; data: Record<string, unknown> }

export class VeloError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export class VeloClient {
  private base: string;
  private f: typeof fetch;
  constructor(private cfg: VeloClientConfig) {
    if (!/^sk_(live|test)_/.test(cfg.apiKey)) throw new Error('apiKey must start with sk_live_ or sk_test_');
    this.base = (cfg.baseUrl ?? 'https://api.velo.finance').replace(/\/$/, '');
    this.f = cfg.fetch ?? fetch;
  }

  private async req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.f(this.base + path, {
      method,
      headers: { authorization: `Bearer ${this.cfg.apiKey}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = res.status === 204 ? undefined : await res.json().catch(() => undefined);
    if (!res.ok) throw new VeloError(res.status, [data?.message].flat().join('; ') || res.statusText);
    return data as T;
  }

  invoices = {
    create: (p: { amount_usdc: string; description?: string; expires_in_minutes?: number }) => this.req<Invoice>('POST', '/invoices', p),
    get: (id: string) => this.req<Invoice>('GET', `/invoices/${encodeURIComponent(id)}`),
    list: (p: { limit?: number; cursor?: string; status?: InvoiceStatus } = {}) =>
      this.req<{ data: Invoice[]; next_cursor: string | null }>('GET', `/invoices?${new URLSearchParams(Object.entries(p).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]))}`),
    cancel: (id: string) => this.req<Invoice>('POST', `/invoices/${encodeURIComponent(id)}/cancel`),
  };

  static webhooks = {
    /** Verify `x-velo-signature` (t=<unix>,v1=<hex>) over the RAW request body. Rejects signatures older than toleranceSec. */
    verify(rawBody: string, signatureHeader: string, secret: string, toleranceSec = 300): boolean {
      const parts = Object.fromEntries(signatureHeader.split(',').map((p) => p.split('=', 2) as [string, string]));
      const t = Number(parts.t);
      if (!parts.v1 || !Number.isFinite(t) || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
      const expected = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest();
      const got = Buffer.from(parts.v1, 'hex');
      return got.length === expected.length && timingSafeEqual(got, expected);
    },
    /** verify() then parse; throws on a bad signature. */
    construct(rawBody: string, signatureHeader: string, secret: string): WebhookEvent {
      if (!VeloClient.webhooks.verify(rawBody, signatureHeader, secret)) throw new Error('invalid Velo webhook signature');
      return JSON.parse(rawBody);
    },
  };
}
