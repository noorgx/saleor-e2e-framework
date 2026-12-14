import { env } from '../env';
import type { SaleorApi } from './saleor';

export type CreatedProduct = { id: string; variantId: string; name: string; slug: string; sku: string; price: number };

type Ids = { channelId: string; warehouseId: string; categoryId: string; productTypeId: string };
let cached: Promise<Ids> | undefined;

const PRODUCT_TYPE_QUERY = `{ productTypes(first: 1, filter: { search: "E2E simple" }) { edges { node { id } } } }`;

/**
 * Looks up (and creates once) what every test product needs: the channel, a warehouse
 * in it, a category and a product type without variant attributes. One lookup per
 * process; parallel workers can still race on the create, so a failed create is
 * followed by a second lookup (the other worker won).
 */
export const catalogIds = (api: SaleorApi): Promise<Ids> => {
  cached ??= lookupIds(api).catch((e) => {
    cached = undefined;
    throw e;
  });
  return cached;
};

const lookupIds = async (api: SaleorApi): Promise<Ids> => {
  const d = await api.gql<{ channel: { id: string; warehouses: { id: string }[] }; categories: { edges: { node: { id: string } }[] } }>(
    `query($channel: String!) { channel(slug: $channel) { id warehouses { id } } categories(first: 1) { edges { node { id } } } }`,
    { channel: env.channel },
  );
  const warehouseId = d.channel.warehouses[0]?.id;
  const categoryId = d.categories.edges[0]?.node.id;
  if (!warehouseId || !categoryId) throw new Error('seed data missing: run scripts/seed.sh');
  return { channelId: d.channel.id, warehouseId, categoryId, productTypeId: await productTypeId(api) };
};

const findProductType = async (api: SaleorApi): Promise<string | undefined> =>
  (await api.gql<{ productTypes: { edges: { node: { id: string } }[] } }>(PRODUCT_TYPE_QUERY)).productTypes.edges[0]?.node.id;

const productTypeId = async (api: SaleorApi): Promise<string> => {
  const found = await findProductType(api);
  if (found) return found;
  try {
    const r = await api.mutate<{ productTypeCreate: { productType: { id: string } } }>(
      `mutation { productTypeCreate(input: { name: "E2E simple", slug: "e2e-simple", kind: NORMAL, hasVariants: false, isShippingRequired: true }) { productType { id } errors { field message } } }`,
    );
    return r.productTypeCreate.productType.id;
  } catch (e) {
    const winner = await findProductType(api);
    if (winner) return winner;
    throw e;
  }
};

/** A published, purchasable product with stock, unique per test run. */
export const createProduct = async (api: SaleorApi, opts: { name?: string; price?: number; stock?: number } = {}): Promise<CreatedProduct> => {
  const ids = await catalogIds(api);
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const name = opts.name ?? `E2E Mug ${suffix}`;
  const slug = `e2e-${suffix}`;
  const sku = `E2E-${suffix}`.toUpperCase();
  const price = opts.price ?? 19.5;

  const p = await api.mutate<{ productCreate: { product: { id: string } } }>(
    `mutation($input: ProductCreateInput!) { productCreate(input: $input) { product { id } errors { field message } } }`,
    { input: { name, slug, productType: ids.productTypeId, category: ids.categoryId, description: null } },
  );
  const productId = p.productCreate.product.id;

  await api.mutate(
    `mutation($id: ID!, $input: ProductChannelListingUpdateInput!) { productChannelListingUpdate(id: $id, input: $input) { errors { field message } } }`,
    { id: productId, input: { updateChannels: [{ channelId: ids.channelId, isPublished: true, visibleInListings: true, isAvailableForPurchase: true }] } },
  );

  const v = await api.mutate<{ productVariantCreate: { productVariant: { id: string } } }>(
    `mutation($input: ProductVariantCreateInput!) { productVariantCreate(input: $input) { productVariant { id } errors { field message } } }`,
    { input: { product: productId, sku, attributes: [], trackInventory: true, stocks: [{ warehouse: ids.warehouseId, quantity: opts.stock ?? 50 }] } },
  );
  const variantId = v.productVariantCreate.productVariant.id;

  await api.mutate(
    `mutation($id: ID!, $input: [ProductVariantChannelListingAddInput!]!) { productVariantChannelListingUpdate(id: $id, input: $input) { errors { field message } } }`,
    { id: variantId, input: [{ channelId: ids.channelId, price }] },
  );

  return { id: productId, variantId, name, slug, sku, price };
};

export const deleteProduct = async (api: SaleorApi, id: string): Promise<void> => {
  await api.mutate(`mutation($id: ID!) { productDelete(id: $id) { errors { field message } } }`, { id });
};

/**
 * Waits until Saleor's own search finds the product. Saleor indexes in a periodic beat
 * job (measured 40 s to about 2 min), with no API to force it; tests that search in a UI
 * wait here first, so a UI failure means the UI, not the timer.
 */
export const waitUntilSearchable = async (api: SaleorApi, name: string, timeoutMs = 180_000): Promise<number> => {
  const start = Date.now();
  for (;;) {
    const r = await api.gql<{ products: { totalCount: number } }>(
      `query($s: String!) { products(first: 1, channel: "default-channel", search: $s) { totalCount } }`,
      { s: name },
    );
    if (r.products.totalCount > 0) return Date.now() - start;
    if (Date.now() - start > timeoutMs) throw new Error(`"${name}" not searchable after ${timeoutMs / 1000} s`);
    await new Promise((res) => setTimeout(res, 3_000));
  }
};
