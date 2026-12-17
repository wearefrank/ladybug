describe('Test api that provides global data', () => {
  it('Custom report action button text is returned as plain text', () => {
    const url = `${Cypress.expose('backendServer')}/ladybug/api/testtool/custom-report-action-button-text`;
    cy.request(url).then((response) => {
      expect(response.status).to.equal(200);
      expect(response.body).to.equal('Custom action');
    });
  });
});
