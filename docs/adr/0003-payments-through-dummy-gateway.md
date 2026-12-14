# 3. Order journeys pay through the API with Saleor's dummy gateway

Date: 2026-12-14. Status: accepted.

## Context

The storefront pays only through payment apps (Adyen, Stripe, Dummy Payment App). With none installed, the payment step shows "No payment gateway configured" and Pay stays disabled. The Saleor Dummy Payment App has no published image to self-host.

## Decision

- Storefront UI tests go up to the payment step and assert that state.
- Journeys complete the same checkout through the API: billing address, delivery method, `checkoutPaymentCreate` with `mirumee.payments.dummy` (token `fully-charged`), `checkoutComplete`. Then staff fulfil in the dashboard UI.

## Consequences

- The UI path for Pay is not covered. Adding the Dummy Payment App (built from source) is listed as next work.
