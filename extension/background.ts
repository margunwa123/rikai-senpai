import { configPromise } from './configuration';
import { RcxDict } from './data';
import { RcxMain } from './rikaichan';

/**
 * Returns a promise for fully initialized RcxMain. Async due to config and
 * RcxDict initialization.
 */
async function createRcxMainPromise(): Promise<RcxMain> {
  const config = await configPromise;
  const dict = await RcxDict.create(config);
  const { enabled } = await chrome.storage.local.get({ enabled: false });
  return RcxMain.create(dict, config, enabled);
}
const rcxMainPromise: Promise<RcxMain> = createRcxMainPromise();

// Most matches RikaiSenpai Search shows for a single query.
const maxSearchResults = 20;

// eslint-disable-next-line @typescript-eslint/no-misused-promises
chrome.action.onClicked.addListener(async (tab) => {
  const rcxMain = await rcxMainPromise;
  rcxMain.inlineToggle(tab);
});

// Passing a promise to `addListener` here allows us to await the promise in tests.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const rcxMain = await rcxMainPromise;
  rcxMain.onTabSelect(activeInfo.tabId);
});

// Keep already-enabled tabs up to date when settings change.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
chrome.storage.onChanged.addListener(async (_changes, area) => {
  if (area === 'sync') {
    const rcxMain = await rcxMainPromise;
    if (rcxMain.enabled) {
      rcxMain.syncTabs();
    }
  }
});

chrome.runtime.onMessage.addListener((request, sender, response) => {
  testOnlyPromiseHolder.onMessagePromise = (async () => {
    const rcxMain = await rcxMainPromise;
    switch (request.type) {
      case 'enable?':
        console.log('enable?');
        if (sender.tab === undefined) {
          throw new TypeError('sender.tab is always defined here.');
        }
        rcxMain.onTabSelect(sender.tab.id);
        break;
      case 'xsearch':
        console.log('xsearch');
        if (request.text === '') {
          break;
        }
        response(rcxMain.search(request.text));
        break;
      case 'searchWords': {
        console.log('searchWords');
        const entry =
          typeof request.text === 'string' && request.text !== ''
            ? rcxMain.dict.wordSearch(request.text, maxSearchResults)
            : null;
        // Render each match on its own so the overlay can show them as
        // separate results rather than one merged popup.
        response({
          results: (entry?.data ?? []).map((data) =>
            rcxMain.dict.makeHtml({ ...entry!, data: [data], hasMore: false })
          ),
        });
        break;
      }
      case 'makehtml':
        console.log('makehtml');
        response(rcxMain.dict.makeHtml(request.entry));
        break;
      case 'switchOnlyReading':
        console.log('switchOnlyReading');
        await chrome.storage.sync.set({
          onlyreading: !rcxMain.config.onlyreading,
        });
        response(true);
        break;
      default:
        console.log('Unknown background request type:');
        console.log(request);
    }
  })();
  return true;
});

// This allows us to await the anonymouse promise in tests.
const testOnlyPromiseHolder = { onMessagePromise: Promise.resolve() };
export { testOnlyPromiseHolder };
export { rcxMainPromise as TestOnlyRxcMainPromise };
