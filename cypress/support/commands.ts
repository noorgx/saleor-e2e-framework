/// <reference types="cypress" />
import type axe from 'axe-core';

declare global {
  namespace Cypress {
    interface Chainable {
      /** Dashboard login once per spec, cached with cy.session (Saleor rate-limits logins). */
      loginDashboard(): Chainable<void>;
      /** GraphQL call against the Saleor API with the cached staff token. */
      gql<T = unknown>(query: string, variables?: Record<string, unknown>): Chainable<T>;
      /** axe-core scan (WCAG 2.1 AA) of the page or a selector; fails on violations not listed. */
      checkA11y(context?: string, knownIds?: string[]): Chainable<void>;
    }
  }
}

Cypress.Commands.add('loginDashboard', () => {
  cy.session(
    'admin',
    () => {
      cy.visit('/dashboard/');
      cy.get('[data-test-id="email"]').type(Cypress.expose('adminEmail') as string);
      cy.env(['adminPassword']).then(({ adminPassword }) => {
        cy.get('[data-test-id="password"]').type(adminPassword as string, { log: false });
      });
      cy.contains('button', 'Log in').click();
      cy.url().should('match', /\/dashboard\/home/);
    },
    {
      validate() {
        cy.visit('/dashboard/home');
        cy.get('aside, [role="complementary"]').should('be.visible');
      },
      cacheAcrossSpecs: true,
    },
  );
});

Cypress.Commands.add('gql', (query: string, variables: Record<string, unknown> = {}) => {
  return cy.task<string>('staffToken', null, { log: false }).then((token) =>
    cy
      .request({ method: 'POST', url: Cypress.expose('apiUrl') as string, headers: { authorization: `Bearer ${token}` }, body: { query, variables } })
      .then((res) => {
        expect(res.body.errors, 'GraphQL errors').to.be.undefined;
        return res.body.data;
      }),
  );
});

Cypress.Commands.add('checkA11y', (context?: string, knownIds: string[] = []) => {
  // Inject the prebuilt browser bundle; the npm entry is CommonJS and does not run in the page.
  cy.readFile('node_modules/axe-core/axe.min.js', { log: false }).then((source: string) => {
    cy.window({ log: false }).then((win) => (win as unknown as { eval: (s: string) => void }).eval(source));
  });
  cy.window({ log: false })
    .then((win) =>
      (win as unknown as { axe: typeof axe }).axe.run(context ?? win.document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      }),
    )
    .then((results) => {
      const fresh = results.violations.filter((v) => !knownIds.includes(v.id));
      for (const v of fresh) Cypress.log({ name: 'a11y', message: `${v.id} (${v.impact}): ${v.help} [${v.nodes.length}]` });
      expect(
        fresh.map((v) => v.id),
        'new accessibility violations',
      ).to.deep.equal([]);
    });
});
