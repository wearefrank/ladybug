import { AUTHENTICATIONS } from "../support/authentications"

// Filename starts with 1 so that these texts are executed before other specs.
// We want to check that the report generator is disabled by default before
// other tests manipulate the report generator state.

describe('dtap.stage=PRD', () => {
  it('Report generator is disabled by default', () => {
    cy.visitAsTester()
    cy.getNumLadybugReports().then(numReports => {
      cy.wrap(numReports).should('equal', 0)
      cy.createReportWithTestPipelineApi('Example1a', 'Adapter1a', 'xxx')
      cy.getNumLadybugReports().should('equal', 0)
    })
  })

  describe('Rerun in debug tab forbidden', () => {
    before(() => {
      // Implicitly logs in
      cy.visitAsTester()
      cy.apiDeleteAllAsTester(Cypress.expose('debugStorageName') as string)
      cy.apiDeleteAllAsTester('Test')
      cy.enterLadybug()
      cy.enableReportGenerator()
      cy.createReportInLadybug('Example1a', 'Adapter1a', 'xxx', 'tester', 'IbisTester')
    })

    // Do not test here for non-existing user. Protection of backend API is done in other tests.
    for (const testUser of Array.from(AUTHENTICATIONS.keys()).filter((user) => user !== 'tester' && user !== 'withoutRoles' && user !== 'xxx' )) {
      it(`Cannot Report rerun as ${testUser}`, () => {
        cy.visitAs(testUser)
        cy.getNumLadybugReports().should('equal', 1)
        cy.inLadybug('[data-cy-debug="tableRow"]')
          .find('td:nth-child(2)')
          .click()
        cy.inLadybug('[data-cy-debug-tree="single"]')
          .should('have.length.at.least', 1)
          .contains('Pipeline Example1a/Adapter1a').within(_ => {
            cy.contains('Pipeline Example1a/Adapter1a').click()
          })
        cy.awaitLoadingSpinner()
        cy.inLadybug('.rerun-result').should('not.exist')
        cy.inLadybug('[data-cy-report="rerun"]').click()
        cy.inLadybug(':contains(Not allowed)')
        cy.awaitLoadingSpinner()
        cy.getNumLadybugReports().should('equal', 1)
      })
    }

    it("When logged in as IbisTester then rerun allowed", () => {
      cy.visitAs('tester')
      cy.getNumLadybugReports().should('equal', 1)
      cy.inLadybug('[data-cy-debug="tableRow"]')
        .find('td:nth-child(2)')
        .click()
      cy.inLadybug('[data-cy-debug-tree="single"]')
        .should('have.length.at.least', 1)
        .contains('Pipeline Example1a/Adapter1a').within(_ => {
          cy.contains('Pipeline Example1a/Adapter1a').click()
        })
      cy.awaitLoadingSpinner()
      cy.inLadybug('.rerun-result').should('not.exist')
      cy.inLadybug('[data-cy-report="rerun"]').click()
      cy.inLadybug('.rerun-result').trimmedText().should('contain', 'checkpoints')
      cy.getNumLadybugReports().should('equal', 2)
    })
  })
})
