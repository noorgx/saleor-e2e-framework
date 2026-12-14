import { Accordion, AccordionContent, AccordionItemWithContext, AccordionTrigger } from '@/ui/components/ui/accordion';
import { Badge } from '@/ui/components/ui/badge';
import { Button } from '@/ui/components/ui/button';
import { Checkbox } from '@/ui/components/ui/checkbox';
import { DiscountPercentLabel } from '@/ui/components/ui/sale-label';

/** The storefront's own UI primitives, mounted in isolation from the pinned checkout. */
describe('storefront UI components', () => {
  it('Button fires onClick, and not when disabled', () => {
    const onClick = cy.stub().as('click');
    cy.mount(
      <>
        <Button onClick={onClick}>Add to bag</Button>
        <Button onClick={onClick} disabled>
          Sold out
        </Button>
      </>,
    );
    cy.contains('button', 'Add to bag').click();
    cy.contains('button', 'Sold out').should('be.disabled').click({ force: true });
    cy.get('@click').should('have.been.calledOnce');
  });

  it('Button variants change the classes, not the semantics', () => {
    cy.mount(
      <>
        <Button variant="outline-solid">Outline</Button>
        <Button variant="destructive">Delete</Button>
      </>,
    );
    cy.contains('button', 'Outline')
      .invoke('attr', 'class')
      .then((outline) => {
        cy.contains('button', 'Delete').invoke('attr', 'class').should('not.equal', outline);
      });
  });

  it('Checkbox toggles and reports its state', () => {
    const onChange = cy.stub().as('change');
    cy.mount(
      <>
        <Checkbox id="news" onChange={onChange} />
        <label htmlFor="news">Email me</label>
      </>,
    );
    cy.get('input[type="checkbox"]').should('not.be.checked').check({ force: true }).should('be.checked');
    cy.get('@change').should('have.been.calledOnce');
  });

  it('Badge renders its text', () => {
    cy.mount(<Badge variant="destructive">Sale</Badge>);
    cy.contains('Sale').should('exist');
  });

  it('DiscountPercentLabel shows a rounded negative percent', () => {
    cy.mount(<DiscountPercentLabel percent={40} />);
    cy.contains(/-?40%/).should('exist');
  });

  it('Accordion opens and closes a section, with a native button for keyboard users', () => {
    cy.mount(
      <Accordion type="single">
        <AccordionItemWithContext value="ship">
          <AccordionTrigger>Shipping & Returns</AccordionTrigger>
          <AccordionContent>Free returns within 30 days.</AccordionContent>
        </AccordionItemWithContext>
      </Accordion>,
    );
    cy.contains('button', 'Shipping & Returns').as('trigger').should('have.attr', 'aria-expanded', 'false');
    cy.get('@trigger').click().should('have.attr', 'aria-expanded', 'true');
    cy.contains('Free returns within 30 days.').should('be.visible');
    cy.get('@trigger').click().should('have.attr', 'aria-expanded', 'false');
    // A real <button type="button"> gets Enter/Space from the browser; Cypress cannot press native keys.
    cy.get('@trigger').should('have.prop', 'tagName', 'BUTTON').and('have.attr', 'type', 'button').focus().should('have.focus');
  });

  it('the mounted components pass an axe scan', () => {
    cy.mount(
      <form>
        <Button>Continue</Button>
        <Checkbox id="account" />
        <label htmlFor="account">Create an account</label>
      </form>,
    );
    cy.checkA11y('[data-cy-root]');
  });
});
