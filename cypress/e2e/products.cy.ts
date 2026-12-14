const PRODUCTS = `query($s: String!) { products(first: 1, filter: { search: $s }, channel: "default-channel") { edges { node { id name } } } }`;

describe('dashboard products', () => {
  beforeEach(() => cy.loginDashboard());

  it('search in tile view shows the seeded "Apple Juice"', () => {
    cy.visit('/dashboard/products/');
    cy.get('[data-test-id="tile-view-button"]').click();
    cy.get('[data-test-id="search-input"]').type('Apple Juice');
    cy.url().should('include', 'query=Apple');
    cy.get('img[alt="Apple Juice"]').should('be.visible');
  });

  it('a product page loads the same data the API returns', () => {
    cy.gql<{ products: { edges: { node: { id: string; name: string } }[] } }>(PRODUCTS, { s: 'Banana Juice' }).then((data) => {
      const node = data.products.edges[0]?.node;
      expect(node, 'seeded product').to.exist;
      cy.intercept('POST', '**/graphql/').as('graphql');
      cy.visit(`/dashboard/products/${node!.id}`);
      cy.wait('@graphql');
      cy.get('input[name="name"]').should('have.value', node!.name);
    });
  });

  it('shows a not-found state for an unknown product id', () => {
    cy.visit('/dashboard/products/UHJvZHVjdDo5OTk5OTk5', { failOnStatusCode: false });
    cy.contains(/not found|doesn.t exist|404/i).should('be.visible');
  });
});
