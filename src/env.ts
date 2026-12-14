/** Where the system under test lives. Defaults match docker/compose.yml and scripts/storefront.sh. */
export const env = {
  apiUrl: process.env.SALEOR_API_URL ?? 'http://localhost:8000/graphql/',
  storefrontUrl: process.env.STOREFRONT_URL ?? 'http://localhost:3000',
  dashboardUrl: process.env.DASHBOARD_URL ?? 'http://localhost:9000',
  channel: process.env.SALEOR_CHANNEL ?? 'default-channel',
  locale: process.env.STOREFRONT_LOCALE ?? 'en',
  // populatedb --createsuperuser creates this account; test-only.
  adminEmail: process.env.SALEOR_ADMIN_EMAIL ?? 'admin@example.com',
  adminPassword: process.env.SALEOR_ADMIN_PASSWORD ?? 'admin',
};

export const storefrontPath = (path = '') => `/${env.locale}/${env.channel}${path}`;
