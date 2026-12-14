import { env } from '../env';
import type { SaleorApi } from './saleor';

export const testAddress = {
  firstName: 'Ada',
  lastName: 'Tester',
  streetAddress1: '1600 Amphitheatre Pkwy',
  city: 'Mountain View',
  postalCode: '94043',
  countryArea: 'CA',
  country: 'US',
  phone: '+16502530000',
};

type CheckoutState = {
  id: string;
  totalPrice: { gross: { amount: number; currency: string } };
  shippingMethods: { id: string; name: string }[];
  isShippingRequired: boolean;
};

const CHECKOUT_FIELDS = `id isShippingRequired totalPrice { gross { amount currency } } shippingMethods { id name }`;

/** Guest checkout through the API. Tests use it to arrange carts and orders quickly. */
export const createCheckout = async (
  api: SaleorApi,
  lines: { variantId: string; quantity: number }[],
  email = 'shopper@example.com',
): Promise<CheckoutState> => {
  const r = await api.mutate<{ checkoutCreate: { checkout: CheckoutState } }>(
    `mutation($input: CheckoutCreateInput!) { checkoutCreate(input: $input) { checkout { ${CHECKOUT_FIELDS} } errors { field message } } }`,
    {
      input: {
        channel: env.channel,
        email,
        lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        shippingAddress: testAddress,
        billingAddress: testAddress,
      },
    },
  );
  return r.checkoutCreate.checkout;
};

/**
 * Finishes a checkout with Saleor's built-in dummy gateway (mirumee.payments.dummy).
 * The storefront's UI pays through payment apps; this path stands in for the payment
 * step so order flows can be tested without a payment app (see ADR 3).
 */
export const completeWithDummyPayment = async (api: SaleorApi, checkoutId: string): Promise<{ orderId: string; number: string; total: number }> => {
  let state = await api.gql<{ checkout: CheckoutState }>(`query($id: ID!) { checkout(id: $id) { ${CHECKOUT_FIELDS} } }`, { id: checkoutId });
  // Billing is entered on the storefront's payment step, which needs a payment app.
  const billing = await api.gql<{ checkout: { billingAddress: { id: string } | null } }>(`query($id: ID!) { checkout(id: $id) { billingAddress { id } } }`, {
    id: checkoutId,
  });
  if (!billing.checkout.billingAddress) {
    await api.mutate(`mutation($id: ID!, $a: AddressInput!) { checkoutBillingAddressUpdate(id: $id, billingAddress: $a) { errors { field message } } }`, {
      id: checkoutId,
      a: testAddress,
    });
  }
  if (state.checkout.isShippingRequired) {
    const method = state.checkout.shippingMethods[0];
    if (!method) throw new Error('no shipping method for the test address');
    await api.mutate(`mutation($id: ID!, $method: ID!) { checkoutDeliveryMethodUpdate(id: $id, deliveryMethodId: $method) { errors { field message } } }`, {
      id: checkoutId,
      method: method.id,
    });
    state = await api.gql<{ checkout: CheckoutState }>(`query($id: ID!) { checkout(id: $id) { ${CHECKOUT_FIELDS} } }`, { id: checkoutId });
  }
  await api.mutate(`mutation($id: ID!, $input: PaymentInput!) { checkoutPaymentCreate(id: $id, input: $input) { errors { field message } } }`, {
    id: checkoutId,
    input: { gateway: 'mirumee.payments.dummy', token: 'fully-charged', amount: state.checkout.totalPrice.gross.amount },
  });
  const done = await api.mutate<{ checkoutComplete: { order: { id: string; number: string; total: { gross: { amount: number } } } } }>(
    `mutation($id: ID!) { checkoutComplete(id: $id) { order { id number total { gross { amount } } } errors { field message } } }`,
    { id: checkoutId },
  );
  const o = done.checkoutComplete.order;
  return { orderId: o.id, number: o.number, total: o.total.gross.amount };
};
