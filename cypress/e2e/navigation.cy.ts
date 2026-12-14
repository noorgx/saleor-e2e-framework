describe('dashboard navigation', () => {
  beforeEach(() => cy.loginDashboard());

  it('opens the main sections from the sidebar', () => {
    cy.visit('/dashboard/home');
    // Labels changed across versions (Products -> Catalog); the test ids did not.
    const sections: [string, RegExp][] = [
      ['products', /\/dashboard\/products/],
      ['orders', /\/dashboard\/orders/],
      ['customers', /\/dashboard\/customers/],
    ];
    for (const [id, url] of sections) {
      cy.get(`aside a[href^="/dashboard/${id}"]`).first().click();
      cy.url().should('match', url);
    }
  });

  it('the products page has no new accessibility violations', () => {
    cy.visit('/dashboard/products/');
    cy.get('input[placeholder="Search products..."]').should('be.visible');
    // Reviewed upstream findings (see tests/a11y/known-issues.ts) are passed in by id.
    cy.checkA11y(undefined, (Cypress.expose('knownDashboardA11y') as string[] | undefined) ?? []);
  });
});
