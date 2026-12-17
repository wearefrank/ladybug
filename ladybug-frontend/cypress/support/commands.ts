/// <reference types="cypress" />
// ***********************************************
// This example commands.ts shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************

import Chainable = Cypress.Chainable;
import JQueryWithSelector = Cypress.JQueryWithSelector;
import { Interception } from 'cypress/types/net-stubbing';

// The tree view of the debug tree. The tree is accessed through the
// data-cy-tree-view-* attributes, which are explained in
// tree-view.component.html. Each node is an element with attribute
// data-cy-tree-view-node. That element does not contain the elements of the
// children of the node, so searching inside it only finds the node's own
// attributes. The structure of the tree is given by attribute
// data-cy-tree-view-parent.
//
// A page can have multiple debug trees, each with its own name. Commands that
// access a debug tree have an optional argument for that name. The default is
// the name used by pages that show a single report.
const SINGLE_DEBUG_TREE = 'single';
const TREE_NODE = '[data-cy-tree-view-node]';
const TREE_ROOT_NODE = `${TREE_NODE}:not([data-cy-tree-view-parent])`;
const TREE_NODE_TEXT = '[data-cy-tree-view-text]';
const TREE_NODE_SELECT = '[data-cy-tree-view-select]';
const TREE_NODE_EXPANSION_TOGGLE = '[data-cy-tree-view-expansion-toggle]';
const TREE_NODE_SELECTED = 'data-cy-tree-view-selected';
const TREE_NODE_EXPANDED = 'data-cy-tree-view-expanded';
const TREE_NODE_COLLAPSED = 'data-cy-tree-view-collapsed';

function debugTree(treeName: string): string {
  return `[data-cy-debug-tree="${treeName}"]`;
}

// Node keys are only unique within a debug tree, so look up related nodes
// within the debug tree that contains the node.
function debugTreeNameOf(node: HTMLElement): string {
  return node.closest('[data-cy-debug-tree]')!.getAttribute('data-cy-debug-tree')!;
}

function treeNodeWithKey(key: string): string {
  return `[data-cy-tree-view-node="${CSS.escape(key)}"]`;
}

function treeNodesWithParent(key: string): string {
  return `[data-cy-tree-view-parent="${CSS.escape(key)}"]`;
}

// A node is shown when all its ancestors are expanded.
function isShownTreeNode(node: HTMLElement): boolean {
  const tree = node.closest('[data-cy-debug-tree]')!;
  for (let parentKey = node.getAttribute('data-cy-tree-view-parent'); parentKey !== null; ) {
    const parent = tree.querySelector(treeNodeWithKey(parentKey))!;
    if (!parent.hasAttribute(TREE_NODE_EXPANDED)) {
      return false;
    }
    parentKey = parent.getAttribute('data-cy-tree-view-parent');
  }
  return true;
}

function treeNodeTextContains(node: HTMLElement, text: string): boolean {
  return Cypress.$(node).find(TREE_NODE_TEXT).text().includes(text);
}

const APPLICATION_COLUMN = 10;

type TabType = 'debug' | 'test';

declare global {
  namespace Cypress {
    interface Chainable {
      initializeApp(): Chainable;

      initializeAppAsUser(username: string, password: string): Chainable;

      resetApp(): Chainable;

      clearTestReports(): Chainable;

      clearDatabaseStorage(): Chainable;

      navigateToTestTabAndAwaitLoadingSpinner(): Chainable;

      navigateToDebugTabAndAwaitLoadingSpinner(): Chainable;

      navigateToTestTab(): Chainable;

      navigateToDebugTab(): Chainable;

      createReport(): Chainable;

      createOtherReport(): Chainable;

      createReportInDatabaseStorage(): Chainable;

      createRunningReport(): Chainable;

      createReportWithLabelNull(): Chainable;

      createReportWithLabelEmpty(): Chainable;

      createReportWithInfopoint(): Chainable;

      createReportWithManyHiddenCheckpoints(): Chainable;

      createReportWithMultipleStartpoints(): Chainable;

      createJsonReport(): Chainable;

      createReportWithMessageContext(): Chainable;

      createReportOnlyLF(): Chainable;

      createReportOnlyCR(): Chainable;

      createReportWithStatusError(): Chainable;

      createReportWithStubStrategyNull(): Chainable;

      createOpenTelemetryReport(): Chainable;

      runOtelTestCompanion(protocol: 'http/json' | 'http/protobuf'): Chainable;

      clearDebugStore(): Chainable;

      clearReportsInProgress(): Chainable;

      checkTestTableNumRows(length: number): Chainable;

      checkTestTableReportsAre(reportNames: string[]): Chainable;

      debugTreeGuardedCopyReport(
        reportName: string,
        numExpandedNodes: number,
        aliasSuffix: string,
      ): Chainable;

      clickRootNodeInFileTree(treeName?: string): Chainable;

      clickEndCheckpointOfThreeNodeReport(): Chainable;

      getRootNodeOfDebugTree(treeName?: string): Chainable;

      getChildNodesInDebugTree(): Chainable;

      getShownNodesOfReportTreeWithText(text: string, treeName?: string): Chainable;

      selectTreeNode(): Chainable;

      checkShownNodeWithTextSelected(reportName: string, index: number, selected: boolean, treeName?: string): Chainable;

      collapseNode(text: string, index: number, treeName?: string): Chainable;

      expandNode(text: string, index: number, treeName?: string): Chainable;

      clickRowInTable(index: number): Chainable;

      checkFileTreeLength(length: number, treeName?: string): Chainable;

      closeDebugTree(): Chainable;

      refreshApp(): Chainable;

      getDebugTableRows(): Chainable;

      checkDebugTableRowsAre(reportNames: string[]): Chainable;

      getTestTableRows(): Chainable;

      assertDebugTableLength(length: number): Chainable;

      selectRowInDebugTable(index: number): Chainable;

      selectRowInTestTable(index: number): Chainable;

      copyReportsToTestTab(names: string[]): Chainable;

      editCheckpointValue(value: string): Chainable;

      debugTabBackToFactorySettings(): Chainable;

      enterSettingsDialogAndExpectReportGenerator(text: string): Chainable;

      checkNavTab(index: number, text: string, selected: boolean): Chainable;

      windowSendPostReportEvent(storageName: string, storageId: number): Chainable;

      uploadTwoReportsAndCheckTabs(): Chainable;

      setHostA(): Chainable;

      setHostB(): Chainable;

      setHost(host: string): Chainable;

      setApplicationX(): Chainable;

      setApplicationY(): Chainable;

      setApplication(application: string): Chainable;

      clearHostAndApplication(): Chainable;

      checkApplicationOfDebugTableRow(index: number, expected: string): Chainable;

      checkNoApplication(rowIndex: number): Chainable;

      openReportByClickInDebugTable(reportIndex: number): Chainable;

      checkRunningBackendOneOf(options: string[]): Chainable;
    }
  }
}

Cypress.Commands.add('initializeApp' as keyof Chainable, (): void => {
  //Custom command to initialize app and wait for all api requests
  cy.visit('');
  awaitLoadingSpinner();
});

Cypress.Commands.add('initializeAppAsUser' as keyof Chainable, (username: string, password: string): void => {
  cy.visit('', {
    auth: {
      username,
      password,
    }
  });
  awaitLoadingSpinner();
})

Cypress.Commands.add('resetApp' as keyof Chainable, (): void => {
  cy.clearDebugStore();
  cy.clearTestReports();
  cy.clearReportsInProgress();
  cy.clearDatabaseStorage();
});

Cypress.Commands.add('clearTestReports' as keyof Chainable, (): void => {
  cy.request({ method: 'DELETE', url: '/api/report/all/Test' }).then(
    (resp: Cypress.Response<ApiResponse>) => {
      expect(resp.status).equal(200);
    },
  );
});

Cypress.Commands.add('clearDatabaseStorage' as keyof Chainable, (): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?clearDatabaseStorage=true`,
  ).then((resp: Cypress.Response<ApiResponse>): void => {
    expect(resp.status).equal(200);
  });
})

Cypress.Commands.add(
  'navigateToTestTabAndAwaitLoadingSpinner' as keyof Chainable,
  (): void => {
    navigateToTabAndAwaitLoadingSpinner('test');
  },
);

Cypress.Commands.add(
  'navigateToDebugTabAndAwaitLoadingSpinner' as keyof Chainable,
  (): void => {
    navigateToTabAndAwaitLoadingSpinner('debug');
  },
);

Cypress.Commands.add('navigateToTestTab' as keyof Chainable, () => {
  navigateToTab('test');
});
Cypress.Commands.add('navigateToDebugTab' as keyof Chainable, () => {
  navigateToTab('debug');
});

Cypress.Commands.add('createReport' as keyof Chainable, (): void => {
  // No cy.visit because then the API call can happen multiple times.
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Simple%20report`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add('createOtherReport' as keyof Chainable, (): void => {
  // No cy.visit because then the API call can happen multiple times.
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Another%20simple%20report`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add(
  'createReportInDatabaseStorage' as keyof Chainable,
  (): void => {
    // No cy.visit because then the API call can happen multiple times.
    cy.request(
      `${Cypress.expose('backendServer')}/index.jsp?createReport=Add%20report%20to%20database%20storage`,
    ).then((resp: Cypress.Response<ApiResponse>) => {
      expect(resp.status).equal(200);
    });
  },
);

Cypress.Commands.add('createRunningReport' as keyof Chainable, (): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Waiting%20for%20thread%20to%20start`,
  ).then((resp: Cypress.Response<ApiResponse>): void => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add(
  'createReportWithLabelNull' as keyof Chainable,
  (): void => {
    // No cy.visit because then the API call can happen multiple times.
    cy.request(
      `${Cypress.expose('backendServer')}/index.jsp?createReport=Message%20is%20null`,
    ).then((resp: Cypress.Response<ApiResponse>) => {
      expect(resp.status).equal(200);
    });
  },
);

Cypress.Commands.add(
  'createReportWithLabelEmpty' as keyof Chainable,
  (): void => {
    // No cy.visit because then the API call can happen multiple times.
    cy.request(
      `${Cypress.expose('backendServer')}/index.jsp?createReport=Message%20is%20an%20empty%20string`,
    ).then((resp: Cypress.Response<ApiResponse>): void => {
      expect(resp.status).equal(200);
    });
  },
);

Cypress.Commands.add(
  'createReportWithInfopoint' as keyof Chainable,
  (): void => {
    // No cy.visit because then the API call can happen multiple times.
    cy.request(
      `${Cypress.expose('backendServer')}/index.jsp?createReport=Hide%20a%20checkpoint%20in%20blackbox%20view`,
    ).then((resp: Cypress.Response<ApiResponse>): void => {
      expect(resp.status).equal(200);
    });
  },
);

// 150 checkpoints that the black box view hides, a checkpoint that all
// views show, then again 150 checkpoints that the black box view hides.
Cypress.Commands.add(
  'createReportWithManyHiddenCheckpoints' as keyof Chainable,
  (): void => {
    // No cy.visit because then the API call can happen multiple times.
    cy.request(
      `${Cypress.expose('backendServer')}/index.jsp?createReport=Report%20with%20many%20hidden%20checkpoints%20around%20a%20visible%20one`,
    ).then((resp: Cypress.Response<ApiResponse>): void => {
      expect(resp.status).equal(200);
    });
  },
);

Cypress.Commands.add(
  'createReportWithMultipleStartpoints' as keyof Chainable,
  (): void => {
    // No cy.visit because then the API call can happen multiple times.
    cy.request(
      `${Cypress.expose('backendServer')}/index.jsp?createReport=Multiple%20startpoints`,
    ).then((resp: Cypress.Response<ApiResponse>): void => {
      expect(resp.status).equal(200);
    });
  },
);

Cypress.Commands.add(
  'createJsonReport' as keyof Chainable,
  (): void => {
    // No cy.visit because then the API call can happen multiple times.
    cy.request(
      `${Cypress.expose('backendServer')}/index.jsp?createReport=Json%20checkpoint`,
    ).then((resp: Cypress.Response<ApiResponse>): void => {
      expect(resp.status).equal(200);
    });
  },
);

Cypress.Commands.add('createReportWithMessageContext' as keyof Chainable, (): void => {
  // No cy.visit because then the API call can happen multiple times.
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Report%20with%20message%20context`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add('createReportOnlyLF' as keyof Chainable, (): void => {
  // No cy.visit because then the API call can happen multiple times.
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Add%20report%20with%20checkpoints%20having%20only%20LF%200x0A`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add('createReportOnlyCR' as keyof Chainable, (): void => {
  // No cy.visit because then the API call can happen multiple times.
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Add%20report%20with%20checkpoints%20having%20only%20CR%200x0D`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add('createReportWithStatusError' as keyof Chainable, (): void => {
  // No cy.visit because then the API call can happen multiple times.
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Complex%20error%20report`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
})

Cypress.Commands.add('createReportWithStubStrategyNull' as keyof Chainable, (): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=Add%20report%20without%20stub%20strategy%20and%20without%20link%20method`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add('createOpenTelemetryReport' as keyof Chainable, (): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?createReport=OpenTelemetry%20report`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
})

// Requires ladybug-otel-test-companion to be built. It sends the whole trace in a single request
// and exits with a non-zero exit code when Ladybug does not accept the trace. The trace is sent to
// the backend configured by exposed Cypress variable backendServer.
Cypress.Commands.add('runOtelTestCompanion' as keyof Chainable, (protocol: 'http/json' | 'http/protobuf'): void => {
  cy.task(
    'runOtelTestCompanion',
    { endpoint: `${Cypress.expose('backendServer')}/ladybug/api/v1/traces`, protocol },
    { timeout: 120_000 },
  );
})

Cypress.Commands.add('clearDebugStore' as keyof Chainable, (): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?clearDebugStorage=true`,
  ).then((resp: Cypress.Response<ApiResponse>): void => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add('clearReportsInProgress' as keyof Chainable, (): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?removeReportsInProgress`,
  ).then((resp: Cypress.Response<ApiResponse>): void => {
    expect(resp.status).equal(200);
  });
});

Cypress.Commands.add(
  'checkTestTableNumRows' as keyof Chainable,
  (length: number): void => {
    cy.getTestTableRows().should('have.length', length);
  },
);

//Will not work with duplicate report names
Cypress.Commands.add(
  'checkTestTableReportsAre' as keyof Chainable,
  (reportNames: string[]): void => {
    cy.checkTestTableNumRows(reportNames.length);
    cy.get('[data-cy-test="tableRow"]').should($rows => {
      // Check each report name exists in the rows
      for (let reportName of reportNames){
        expect($rows.text()).to.include(reportName);
        // Please mind that we don't want null. There was an issue about this in the past.
        expect($rows.text()).not.to.include('null');
      }
    });
  },
);

Cypress.Commands.add(
  'debugTreeGuardedCopyReport' as keyof Chainable,
  (reportName: string, numExpandedNodes: number, aliasSuffix: string): void => {
    const alias = `debugTreeGuardedCopyReport_${aliasSuffix}`;
    cy.get(debugTree(SINGLE_DEBUG_TREE))
      .find(`${TREE_NODE_TEXT}:contains(${reportName})`)
      .should('have.length', numExpandedNodes);
    cy.intercept({
      method: 'PUT',
      hostname: 'localhost',
      url: /\/api\/report\/store\/*?/g,
      times: 1,
    }).as(alias);
    cy.get('[data-cy-debug-editor="copy"]').click();
    cy.wait(`@${alias}`).then((res: Interception): void => {
      cy.wrap(res).its('request.url').should('contain', 'Test');
      cy.wrap(res).its('request.body').as('requestBody');
      cy.get('@requestBody').its('Debug').should('have.length', 1);
      cy.wrap(res).its('response.statusCode').should('equal', 200);
      cy.log('Api call to copy report has been completed');
    });
  },
);

Cypress.Commands.add('clickRootNodeInFileTree' as keyof Chainable, (treeName: string = SINGLE_DEBUG_TREE): void => {
  cy.wait(200);
  cy.getRootNodeOfDebugTree(treeName).selectTreeNode();
});

// The report node has one child, the startpoint. The end checkpoint is
// the first child of that startpoint.
Cypress.Commands.add('clickEndCheckpointOfThreeNodeReport' as keyof Chainable, (): void => {
  cy.getRootNodeOfDebugTree()
    .getChildNodesInDebugTree()
    .eq(0)
    .getChildNodesInDebugTree()
    .eq(0)
    .selectTreeNode();
});

// The node of the report, the root of the debug tree.
Cypress.Commands.add('getRootNodeOfDebugTree' as keyof Chainable, (treeName: string = SINGLE_DEBUG_TREE): void => {
  cy.get(debugTree(treeName)).find(TREE_ROOT_NODE).should('have.length', 1);
});

// The direct children of the subject, which is a node of a debug tree.
Cypress.Commands.add(
  'getChildNodesInDebugTree' as keyof Chainable,
  { prevSubject: 'element' },
  (node: JQueryWithSelector<HTMLElement>): void => {
    cy.get(debugTree(debugTreeNameOf(node[0]))).find(treeNodesWithParent(node.attr('data-cy-tree-view-node')!));
  },
);

// Returns the shown nodes whose text contains the argument, in the order in
// which they are shown. A node is shown when all its ancestors are expanded.
Cypress.Commands.add('getShownNodesOfReportTreeWithText' as keyof Chainable, (text: string, treeName: string = SINGLE_DEBUG_TREE): void => {
  cy.get(debugTree(treeName))
    .find(TREE_NODE)
    .filter((_, node) => isShownTreeNode(node) && treeNodeTextContains(node, text));
});

// Selects the subject, which is a node of a tree view, the way a user does.
Cypress.Commands.add(
  'selectTreeNode' as keyof Chainable,
  { prevSubject: 'element' },
  (node: JQueryWithSelector<HTMLElement>): void => {
    cy.wrap(node).find(TREE_NODE_SELECT).should('have.length', 1).click();
  },
);

Cypress.Commands.add('checkShownNodeWithTextSelected' as keyof Chainable, (reportName: string, index: number, selected: boolean, treeName: string = SINGLE_DEBUG_TREE): void => {
  const predicate: string = selected === true ? 'have.attr' : 'not.have.attr';
  cy.getShownNodesOfReportTreeWithText(reportName, treeName).eq(index).should(predicate, TREE_NODE_SELECTED);
})

Cypress.Commands.add('collapseNode' as keyof Chainable, (text: string, index: number, treeName: string = SINGLE_DEBUG_TREE): void => {
  // Separate step, because have.attr changes the subject to the attribute value.
  cy.getShownNodesOfReportTreeWithText(text, treeName).eq(index).should('have.attr', TREE_NODE_EXPANDED);
  cy.getShownNodesOfReportTreeWithText(text, treeName)
    .eq(index)
    .find(TREE_NODE_EXPANSION_TOGGLE)
    .should('have.length', 1)
    .click();
})

Cypress.Commands.add('expandNode' as keyof Chainable, (text: string, index: number, treeName: string = SINGLE_DEBUG_TREE): void => {
  // Separate step, because have.attr changes the subject to the attribute value.
  cy.getShownNodesOfReportTreeWithText(text, treeName).eq(index).should('have.attr', TREE_NODE_COLLAPSED);
  cy.getShownNodesOfReportTreeWithText(text, treeName)
    .eq(index)
    .find(TREE_NODE_EXPANSION_TOGGLE)
    .should('have.length', 1)
    .click();
})

Cypress.Commands.add(
  'clickRowInTable' as keyof Chainable,
  (index: number): void => {
    cy.getDebugTableRows().eq(index).click();
  },
);

Cypress.Commands.add(
  'checkFileTreeLength' as keyof Chainable,
  (length: number, treeName: string = SINGLE_DEBUG_TREE): void => {
    // A debug tree has at most one root: the open report.
    cy.get(debugTree(treeName)).find(TREE_ROOT_NODE).should('have.length', length);
  },
);

// Clicking the close button occasionally has no effect (observed on CI), most likely
// because the report/checkpoint value panel is mid re-render when the click lands.
// Retry the click itself instead of only retrying the assertion, since the tree
// never becomes empty on its own if the click was never actually handled.
Cypress.Commands.add(
  'closeDebugTree' as keyof Chainable,
  (): void => {
    const MAX_ATTEMPTS = 3;
    const attemptClose = (attemptsLeft: number): void => {
      cy.get('[data-cy-debug-tree="close"]').click();
      cy.get('body').then(($body) => {
        const stillOpen = $body.find(`${debugTree(SINGLE_DEBUG_TREE)} ${TREE_ROOT_NODE}`).length > 0;
        if (stillOpen && attemptsLeft > 1) {
          attemptClose(attemptsLeft - 1);
        } else if (stillOpen) {
          throw new Error(
            `closeDebugTree: clicked [data-cy-debug-tree="close"] ${MAX_ATTEMPTS} times, but the debug tree still has open items`,
          );
        }
      });
    };
    attemptClose(MAX_ATTEMPTS);
  },
);

Cypress.Commands.add('refreshApp' as keyof Chainable, (): void => {
  cy.get('[data-cy-debug="refresh"]').click();
  awaitLoadingSpinner();
});

Cypress.Commands.add('getDebugTableRows' as keyof Chainable, (): Chainable => {
  return cy.get('[data-cy-debug="tableRow"]');
});

Cypress.Commands.add('checkDebugTableRowsAre' as keyof Chainable, (reportNames: string[]): Chainable => {
  const NAME_COLUMN_INDEX = 4;
  cy.getDebugTableRows().should('have.length', reportNames.length);
  for (let rowIndex = 0; rowIndex < reportNames.length; ++rowIndex) {
    cy.getDebugTableRows()
      .eq(rowIndex)
      .find('td')
      .eq(NAME_COLUMN_INDEX)
      .invoke('text')
      .should('contain', reportNames[rowIndex]);
  }
})

Cypress.Commands.add('getTestTableRows' as keyof Chainable, (): Chainable => {
  return cy.get('[data-cy-test="tableRow"]');
});

Cypress.Commands.add(
  'assertDebugTableLength' as keyof Chainable,
  (length: number): void => {
    length === 0
      ? cy.getDebugTableRows().should('not.exist')
      : cy.getDebugTableRows().should('have.length', length);
  },
);

Cypress.Commands.add(
  'selectRowInDebugTable' as keyof Chainable,
  (index: number): Chainable => {
    cy.get('[data-cy-debug="selectOne"]').eq(index).click();
  },
);

Cypress.Commands.add(
  'selectRowInTestTable' as keyof Chainable,
  (index: number): Chainable => {
    cy.get('[data-cy-test="selectOne"]').eq(index).click();
  },
);

Cypress.Commands.add('copyReportsToTestTab' as keyof Chainable, (names: string[]): Chainable => {
  for (let name of names) {
    cy.get('[data-cy-debug="tableRow"]').find(`td:contains(${name})`).click()
    // Opening the report is asynchronous. Without waiting, the copy button may
    // still copy the previously opened report.
    cy.getShownNodesOfReportTreeWithText(name).should('exist');
    cy.intercept({
      method: 'PUT',
      url: /\/api\/report\/store\//,
      times: 1,
    }).as('copyReportToTestTab');
    cy.get('[data-cy-debug-editor="copy"]').click();
    cy.wait('@copyReportToTestTab');
  }
})

Cypress.Commands.add('editCheckpointValue' as keyof Chainable, (value: string): Chainable => {
  // Monaco is loaded asynchronously after cy.visit(), so instead of a fixed wait
  // (which is racy under CI load), retry until an editor instance actually exists.
  cy.window({ timeout: 10_000 })
    .should((win: any) => {
      expect(win.monaco?.editor?.getEditors()?.length).to.be.greaterThan(0);
    })
    .then((win: any) => {
      const editor = win.monaco.editor.getEditors()[0];
      editor.executeEdits('', [{
        range: editor.getModel().getFullModelRange(),
        text: value
      }]);
    });
});

Cypress.Commands.add('enterSettingsDialogAndExpectReportGenerator' as keyof Chainable, (text: string): Chainable => {
  cy.get('[data-cy-debug="openSettings"]').as('openSettingsModal').click();
  cy.get('[data-cy-settings="nav-server"]').click();
  cy.get('[data-cy-settings="generatorEnabled"] option:selected').should('have.text', text);
});

Cypress.Commands.add('debugTabBackToFactorySettings' as keyof Chainable, (): Chainable => {
  cy.get('[data-cy-debug="openSettings"]').as('openSettingsModal').click();
  cy.get('[data-cy-settings="factoryReset"]').click();
})

Cypress.Commands.add('checkNavTab' as keyof Chainable, (index: number, text: string, selected: boolean) => {
  cy.get(`[data-cy-nav-tab]:eq(${index})`).should('contain.text', text);
  if (selected) {
    cy.get(`[data-cy-nav-tab]:eq(${index})`).find('.active').should('be.visible');
  } else {
    cy.get(`[data-cy-nav-tab]:eq(${index})`).find('.active').should('not.exist');
  }
})

Cypress.Commands.add('windowSendPostReportEvent' as keyof Chainable, (storageName: string, storageId: number) => {
  cy.window().then(win => {
      win.postMessage({ action: 'ladybug-openReport', storageName: storageName, storageId: storageId }, '*');
  });
})

Cypress.Commands.add('uploadTwoReportsAndCheckTabs' as keyof Chainable, () => {
  cy.fixture('twoReports.zip', 'binary')
    .then(Cypress.Blob.binaryStringToBlob)
    .then((fileContent) => {
      cy.get('[data-cy-debug="upload"]').find('input').attachFile({
        fileContent,
        fileName: 'twoReports.zip',
      });
    });
  cy.get('[data-cy-nav-tab]').should('have.length', 4);
  cy.checkNavTab(0, 'Debug', false);
  cy.checkNavTab(1, 'Test', false);
  cy.checkNavTab(2, 'Adapter1a', false);
  cy.checkNavTab(3, 'Adapter1b', true);
})

Cypress.Commands.add('setHostA' as keyof Chainable, () => {
  cy.setHost('Host%20A');
})

Cypress.Commands.add('setHostB' as keyof Chainable, () => {
  cy.setHost('Host%20B');
})

Cypress.Commands.add('setHost' as keyof Chainable, (host: string): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?setHost=${host}`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
})

Cypress.Commands.add('setApplicationX' as keyof Chainable, () => {
  cy.setApplication('Application%20X');
})

Cypress.Commands.add('setApplicationY' as keyof Chainable, () => {
  cy.setApplication('Application%20Y');
})

Cypress.Commands.add('setApplication' as keyof Chainable, (application: string): void => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?setApplication=${application}`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
})

Cypress.Commands.add('clearHostAndApplication' as keyof Chainable, () => {
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?clearHost`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
  cy.request(
    `${Cypress.expose('backendServer')}/index.jsp?clearApplication`,
  ).then((resp: Cypress.Response<ApiResponse>) => {
    expect(resp.status).equal(200);
  });
})

Cypress.Commands.add('checkApplicationOfDebugTableRow' as keyof Chainable, (index: number, expected: string): void => {
  cy.getDebugTableRows().eq(index).find('td').eq(APPLICATION_COLUMN).should('contain.text', expected);
})

Cypress.Commands.add('checkNoApplication' as keyof Chainable, (rowIndex: number) => {
  cy.getDebugTableRows().eq(rowIndex).find('td').eq(APPLICATION_COLUMN).should('not.exist');
})

Cypress.Commands.add('openReportByClickInDebugTable', (reportIndex: number) => {
  // Do not click the <tr> element directly. That hits the center of the table row.
  // Some day that might no longer be covered by a table cell. We also avoid
  // hitting the checkbox by taking <td> index 1 instead of 0.
  cy.getDebugTableRows().eq(reportIndex).find('td').eq(1).click();
})

Cypress.Commands.add('checkRunningBackendOneOf', (options: string[]) => {
  cy.request(
    `${Cypress.expose('backendServer')}/webapp-id.txt`,
  ).then((resp: Cypress.Response<string>) => {
    expect(resp.status).to.equal(200);
    const actual: string = String(resp.body).trim();
    expect(actual, 'running backend (webapp-id.txt)').to.be.oneOf(options);
  });
});

function awaitLoadingSpinner(): void {
  cy.get('[data-cy-loading-spinner]', { timeout: 10000 }).should('not.exist');
}

//More string values can be added for each tab that can be opened
function navigateToTabAndAwaitLoadingSpinner(tab: TabType): void {
  cy.visit('');
  cy.get(`[data-cy-nav-tab="${tab}"]`).click();
  awaitLoadingSpinner();
}

function navigateToTab(tab: TabType): void {
  cy.get(`[data-cy-nav-tab="${tab}"]`).click();
}

interface ApiResponse {
  status: boolean;
}
