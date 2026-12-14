import { existsSync, readFileSync } from 'node:fs';
import { env } from '../env';

type GraphQLError = { message: string };
type Result<T> = { data?: T; errors?: GraphQLError[] };

export class SaleorApiError extends Error {}

/**
 * Thin GraphQL client for test setup and cleanup. Tests arrange data through the
 * API (fast, deterministic) and use the browser only for what they verify.
 */
export class SaleorApi {
  constructor(
    private readonly token?: string,
    private readonly url = env.apiUrl,
  ) {}

  /** Token from global setup (an app token); falls back to a staff login. */
  /** App token written by the setup project (tests/app-token.setup.ts); else a staff login. */
  static async forTests(): Promise<SaleorApi> {
    const file = '.auth/app-token.txt';
    const token = process.env.SALEOR_APP_TOKEN ?? (existsSync(file) ? readFileSync(file, 'utf8').trim() : undefined);
    return token ? new SaleorApi(token) : SaleorApi.asAdmin();
  }

  static async asAdmin(email = env.adminEmail, password = env.adminPassword): Promise<SaleorApi> {
    const res = await new SaleorApi().gql<{ tokenCreate: { token: string | null; errors: { message: string }[] } }>(
      `mutation($email: String!, $password: String!) { tokenCreate(email: $email, password: $password) { token errors { message } } }`,
      { email, password },
    );
    if (!res.tokenCreate.token) throw new SaleorApiError(`login failed: ${JSON.stringify(res.tokenCreate.errors)}`);
    return new SaleorApi(res.tokenCreate.token);
  }

  get accessToken(): string | undefined {
    return this.token;
  }

  async gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(this.token ? { authorization: `Bearer ${this.token}` } : {}) },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new SaleorApiError(`HTTP ${res.status} from Saleor`);
    const body = (await res.json()) as Result<T>;
    if (body.errors?.length) throw new SaleorApiError(body.errors.map((e) => e.message).join('; '));
    if (!body.data) throw new SaleorApiError('empty response');
    return body.data;
  }

  /** Throws on a mutation's `errors` list (Saleor returns 200 with field errors). */
  async mutate<T = Record<string, unknown>>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const data = await this.gql<T>(query, variables);
    type Payload = { errors?: { field?: string | null; message: string }[] } | null;
    for (const [name, payload] of Object.entries(data as Record<string, Payload>)) {
      if (payload?.errors?.length) throw new SaleorApiError(`${name}: ${payload.errors.map((e) => `${e.field ?? ''} ${e.message}`).join('; ')}`);
    }
    return data;
  }
}
