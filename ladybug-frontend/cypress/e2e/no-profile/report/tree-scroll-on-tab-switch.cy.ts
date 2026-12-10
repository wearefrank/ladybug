// The names of the constants differ from those in views-scrolling.cy.ts:
// spec files share one scope when TypeScript checks them together.
const TREE = '[data-cy-debug-tree="root"]';
const HIDDEN_CHECKPOINT_TEXT = 'Hide this checkpoint';
// How far the tree is scrolled down, in pixels. The report has about 300
// nodes, so the tree can scroll much further than this.
const SCROLL_TOP = 1000;
// Pause in milliseconds after each step, so that someone watching the test
// in the interactive runner (cypress open) can see the tree scroll and the
// tabs change. Not used with cypress run, which does not wait.
const WATCH_DELAY = 1500;

// When the user switches to another tab, the app keeps the component of
// the tab, but the elements of the tab are removed from the page. The
// browser then forgets how far the debug tree was scrolled. These tests
// check that the debug tree is scrolled as before when the user comes
// back.
describe('Scroll position of the debug tree when switching tabs', () => {
  beforeEach(() => {
    cy.resetApp();
    cy.createReportWithManyHiddenCheckpoints();
    cy.initializeApp();
  });

  afterEach(() => {
    cy.resetApp();
    cy.initializeApp();
  });

  it('keeps the scroll position of a report in the debug tab', () => {
    cy.clickRowInTable(0);
    scrollDebugTreeDown();
    cy.navigateToTestTab();
    pauseToWatch();
    cy.navigateToDebugTab();
    debugTreeShouldBeScrolledDown();
    pauseToWatch();
  });

  it('keeps the scroll position of a report in its own tab', () => {
    cy.selectRowInDebugTable(0);
    cy.get('[data-cy-debug="openReportTab"]').click();
    cy.url().should('include', '/report/');
    scrollDebugTreeDown();
    cy.navigateToDebugTab();
    pauseToWatch();
    cy.get('[data-cy-nav-tab="report"]').click();
    debugTreeShouldBeScrolledDown();
    pauseToWatch();
  });
});

function scrollDebugTreeDown(): void {
  // Wait until the tree shows all nodes, otherwise it cannot scroll yet.
  cy.getShownNodesOfReportTreeWithText(HIDDEN_CHECKPOINT_TEXT).should('have.length', 300);
  pauseToWatch();
  // In the interactive runner the tree scrolls slowly, so it can be seen.
  cy.get(TREE).scrollTo(0, SCROLL_TOP, { duration: isWatched() ? WATCH_DELAY : 0 });
  cy.get(TREE).invoke('scrollTop').should('equal', SCROLL_TOP);
  pauseToWatch();
}

function debugTreeShouldBeScrolledDown(): void {
  cy.get(TREE).invoke('scrollTop').should('equal', SCROLL_TOP);
}

// Pauses only in the interactive runner, see WATCH_DELAY.
function pauseToWatch(): void {
  if (isWatched()) {
    cy.wait(WATCH_DELAY);
  }
}

function isWatched(): boolean {
  return Cypress.config('isInteractive');
}
