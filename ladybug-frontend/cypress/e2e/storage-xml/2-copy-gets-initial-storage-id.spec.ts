// The Test tab is an XmlStorage whose reports folder is
// ladybug-test-webapp-common/src/test/testtool, a folder under version control.
// It contains two human editable report xml files (see 1-pre-existing-report.spec.ts)
// that XmlStorage refuses to delete, so cy.resetApp() / cy.clearTestReports()
// (Delete All) cannot be used here. Instead this spec deletes only the reports it
// copied, before and after running, so that it does not depend on the order of the
// specs and leaves the folder as it was.
//
// XmlStorage reserves storage ids below 1000000 for human editable report xml, so a
// report copied to an otherwise empty storage should get storage id 1000000. The
// pre-existing reports have storage ids 3 and -1 and do not influence this.

import { STORAGE_ID_COLUMN } from 'cypress/support/e2e';

const STORAGE_ID_HEADING = 'Storage Id';
const PRE_EXISTING_REPORTS = ['reportWithoutStorageId', 'reportWithStorageId'];
const EXPECTED_INITIAL_STORAGE_ID = '1000000';

describe('Copy to test tab with xml storage', () => {
  before(() => {
    deleteCopiedTestReports();
    cy.clearDebugStore();
  });

  beforeEach(() => cy.initializeApp());

  after(() => {
    deleteCopiedTestReports();
    cy.clearDebugStore();
  });

  it('Report copied to empty xml storage gets the initial storage id', () => {
    cy.createReport();
    cy.initializeApp();
    cy.copyReportsToTestTab(['Simple report']);
    cy.navigateToTestTabAndAwaitLoadingSpinner();
    showStorageIdColumn();
    cy.getTestTableRows()
      .contains('Simple report')
      .parent()
      .find('td')
      .eq(STORAGE_ID_COLUMN)
      .invoke('text')
      .then((text: string) => expect(text.trim()).to.equal(EXPECTED_INITIAL_STORAGE_ID));
  });
});

// Deletes every report in the Test storage except the pre-existing human editable
// ones. Deletes one report per request and asks for the list again afterwards,
// because XmlStorage may renumber reports without a storage id after a file has
// been deleted.
function deleteCopiedTestReports(): void {
  cy.request({
    method: 'GET',
    url: '/api/metadata/Test?metadataNames=storageId&metadataNames=name',
  }).then((resp: Cypress.Response<Record<string, string>[]>) => {
    expect(resp.status).equal(200);
    const copied = resp.body.filter((report) => !PRE_EXISTING_REPORTS.includes(report['name']));
    if (copied.length > 0) {
      cy.request({
        method: 'DELETE',
        url: '/api/report/Test',
        qs: { storageIds: copied[0]['storageId'] },
      }).then((deleteResp: Cypress.Response<unknown>) => {
        expect(deleteResp.status).equal(200);
        deleteCopiedTestReports();
      });
    }
  });
}

function showStorageIdColumn(): void {
  cy.get('[data-cy-test="showHideStorageIds"]').should('contain.text', 'Show');
  cy.get('[data-cy-test="showHideStorageIds"]').click();
  cy.get('[data-cy-test="showHideStorageIds"]').should('contain.text', 'Hide');
  cy.get('[data-cy-test="tableHeaderRow"]').contains(STORAGE_ID_HEADING).should('be.visible');
}
