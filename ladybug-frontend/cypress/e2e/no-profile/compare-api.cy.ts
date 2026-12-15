// Tests the API call that compares two reports. The two reports are created by
// index.jsp. See there for their checkpoints:
//
// First report                     Second report
// 0 Startpoint Compare link methods   0 Startpoint Compare link methods
// 1 Infopoint Info                    1 Startpoint Pipe
// 2 Startpoint Pipe                   2 Infopoint Info
// 3 Infopoint Info (inside Pipe)      3 Endpoint Pipe
// 4 Endpoint Pipe                     4 Infopoint Info
// 5 Infopoint Extra info              5 Endpoint Compare link methods
// 6 Endpoint Compare link methods
describe('Test api that compares reports', () => {
  let firstStorageId: number;
  let secondStorageId: number;

  before(() => {
    cy.resetApp();
    createReport('Compare link methods first report');
    createReport('Compare link methods second report');
    // Both reports have the same name. The metadata is ordered by creation time.
    cy.request(`${apiUrl()}/metadata/Debug?metadataNames=storageId&metadataNames=name`).then((response) => {
      expect(response.status).to.equal(200);
      expect(response.body).to.have.length(2);
      firstStorageId = Number(response.body[0].storageId);
      secondStorageId = Number(response.body[1].storageId);
    });
  });

  after(() => {
    cy.resetApp();
  });

  it('Possible link methods can be requested and are accepted when comparing reports', () => {
    cy.request(`${apiUrl()}/testtool/link-methods`).then((response) => {
      expect(response.status).to.equal(200);
      expect(response.body).to.have.members(['PATH_AND_TYPE', 'NTH_NAME_AND_TYPE', 'CHECKPOINT_NR']);
      for (const linkMethod of response.body as string[]) {
        compare(linkMethod).then((compareResponse) => checkReports(compareResponse));
      }
    });
  });

  it('When link method is CHECKPOINT_NR then checkpoints are linked by index', () => {
    compare('CHECKPOINT_NR').then((response) => {
      checkReports(response);
      checkLinks(response, [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
        [5, 5],
      ]);
    });
  });

  it('When link method is NTH_NAME_AND_TYPE then checkpoints are linked by occurrence of name and type', () => {
    compare('NTH_NAME_AND_TYPE').then((response) => {
      checkReports(response);
      checkLinks(response, [
        [0, 0],
        [1, 2],
        [2, 1],
        [3, 4],
        [4, 3],
        [6, 5],
      ]);
    });
  });

  it('When link method is PATH_AND_TYPE then checkpoints are linked by path and type', () => {
    compare('PATH_AND_TYPE').then((response) => {
      checkReports(response);
      checkLinks(response, [
        [0, 0],
        [1, 4],
        [2, 1],
        [3, 2],
        [4, 3],
        [6, 5],
      ]);
    });
  });

  it('When reports are compared in the other order then the links are reversed', () => {
    compare('PATH_AND_TYPE', true).then((response) => {
      expect(response.status).to.equal(200);
      expect(response.body.firstReport.storageId).to.equal(secondStorageId);
      expect(response.body.secondReport.storageId).to.equal(firstStorageId);
      checkLinks(response, [
        [0, 0],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 1],
        [5, 6],
      ]);
    });
  });

  it('When link method is invalid then an error is returned', () => {
    cy.request({
      url: compareUrl('INVALID_LINK_METHOD', false),
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.equal(400);
    });
  });

  it('When report does not exist then not found is returned', () => {
    cy.request({
      url: `${apiUrl()}/report/compare/Debug/${firstStorageId}/Debug/999999?linkMethod=PATH_AND_TYPE`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.equal(404);
    });
  });

  function compare(linkMethod: string, reversed = false): Cypress.Chainable<Cypress.Response<any>> {
    return cy.request(compareUrl(linkMethod, reversed));
  }

  function compareUrl(linkMethod: string, reversed: boolean): string {
    const first = reversed ? secondStorageId : firstStorageId;
    const second = reversed ? firstStorageId : secondStorageId;
    return `${apiUrl()}/report/compare/Debug/${first}/Debug/${second}?linkMethod=${linkMethod}`;
  }

  function checkReports(response: Cypress.Response<any>): void {
    expect(response.status).to.equal(200);
    const firstReport = response.body.firstReport;
    const secondReport = response.body.secondReport;
    expect(firstReport.storageId).to.equal(firstStorageId);
    expect(firstReport.storageName).to.equal('Debug');
    expect(firstReport.name).to.equal('Compare link methods');
    expect(firstReport.children[0].message).to.equal('First report');
    expect(secondReport.storageId).to.equal(secondStorageId);
    expect(secondReport.storageName).to.equal('Debug');
    expect(secondReport.name).to.equal('Compare link methods');
    expect(secondReport.children[0].message).to.equal('Second report');
  }
});

// The view selects the checkpoints of the returned reports, but the links are calculated
// from all checkpoints. Both reports are created by index.jsp and have these checkpoints:
//
// 0 Startpoint Hide a checkpoint in blackbox view
// 1 Infopoint Hide this checkpoint                  (omitted by view Black box)
// 2 Infopoint This checkpoint should be visible
// 3 Endpoint Hide a checkpoint in blackbox view
describe('Test api that compares reports with a view', () => {
  let firstStorageId: number;
  let secondStorageId: number;

  before(() => {
    cy.resetApp();
    createReport('Hide a checkpoint in blackbox view');
    createReport('Hide a checkpoint in blackbox view');
    cy.request(`${apiUrl()}/metadata/Debug?metadataNames=storageId&metadataNames=name`).then((response) => {
      expect(response.status).to.equal(200);
      expect(response.body).to.have.length(2);
      firstStorageId = Number(response.body[0].storageId);
      secondStorageId = Number(response.body[1].storageId);
    });
  });

  after(() => {
    cy.resetApp();
  });

  it('When no view is given then all checkpoints are returned', () => {
    cy.request(compareUrl()).then((response) => {
      expect(response.status).to.equal(200);
      expect(shownCheckpointIndexes(response.body.firstReport, firstStorageId)).to.deep.equal([0, 1, 2, 3]);
      expect(shownCheckpointIndexes(response.body.secondReport, secondStorageId)).to.deep.equal([0, 1, 2, 3]);
      checkLinks(response, [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
      ]);
    });
  });

  it('When a view is given then checkpoints omitted by the view are not returned but can be linked', () => {
    cy.request(`${compareUrl()}&view=${encodeURIComponent('Black box')}`).then((response) => {
      expect(response.status).to.equal(200);
      expect(shownCheckpointIndexes(response.body.firstReport, firstStorageId)).to.deep.equal([0, 2, 3]);
      expect(shownCheckpointIndexes(response.body.secondReport, secondStorageId)).to.deep.equal([0, 2, 3]);
      expect(shownCheckpointNames(response.body.firstReport)).not.to.include('Hide this checkpoint');
      expect(shownCheckpointNames(response.body.secondReport)).not.to.include('Hide this checkpoint');
      checkLinks(response, [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
      ]);
    });
  });

  it('When view does not exist then not found is returned', () => {
    cy.request({
      url: `${compareUrl()}&view=NonExistingView`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.equal(404);
    });
  });

  function compareUrl(): string {
    return `${apiUrl()}/report/compare/Debug/${firstStorageId}/Debug/${secondStorageId}?linkMethod=CHECKPOINT_NR`;
  }

  // Checkpoint uids have the form <storageId>#<index>.
  function shownCheckpointIndexes(shownReport: any, storageId: number): number[] {
    return flattenCheckpoints(shownReport).map((checkpoint: any) => {
      const [uidStorageId, index] = checkpoint.uid.split('#');
      expect(Number(uidStorageId)).to.equal(storageId);
      return Number(index);
    });
  }

  function shownCheckpointNames(shownReport: any): string[] {
    return flattenCheckpoints(shownReport).map((checkpoint: any) => checkpoint.name);
  }
});

function flattenCheckpoints(node: any): any[] {
  const result: any[] = [];
  for (const child of node.children ?? []) {
    result.push(child, ...flattenCheckpoints(child));
  }
  return result;
}

function checkLinks(response: Cypress.Response<any>, expected: number[][]): void {
  const actual = response.body.links.map((link: any) => [link.firstCheckpointId, link.secondCheckpointId]);
  expect(actual).to.deep.equal(expected);
}

function apiUrl(): string {
  return `${Cypress.expose('backendServer')}/ladybug/api`;
}

function createReport(name: string): void {
  cy.request(`${Cypress.expose('backendServer')}/index.jsp?createReport=${encodeURIComponent(name)}`).then(
    (response) => {
      expect(response.status).to.equal(200);
    },
  );
}
