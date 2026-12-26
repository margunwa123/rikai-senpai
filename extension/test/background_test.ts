import { expect, use } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import sinon from 'sinon';
import sinonChai from 'sinon-chai';

import { Config } from '../configuration';
import { DictEntryData } from '../data';
import { RcxMain } from '../rikaichan';
import { stubbedChrome as chrome } from './chrome_stubs';

use(sinonChai);
use(chaiAsPromised);

let rcxMain: RcxMain;
let onMessagePromiseHolder: { onMessagePromise: Promise<void> };

describe('background.ts', function () {
  // Increase timeout from 2000ms since data tests can take longer.
  // Make it relative to current timeout so config level changes are taken
  // into account. (ie browserstack)
  this.timeout(this.timeout() * 2);

  before(async function () {
    // Resolve config fetch with minimal config object.
    chrome.storage.sync.get.yields({ kanjiInfo: [] });
    chrome.storage.local.get.returns(Promise.resolve({ enabled: false }));
    // Imports only run once so run in `before` to make it deterministic.
    const { TestOnlyRxcMainPromise, testOnlyPromiseHolder } =
      await import('../background');
    onMessagePromiseHolder = testOnlyPromiseHolder;
    rcxMain = await TestOnlyRxcMainPromise;
  });

  beforeEach(function () {
    // Only reset the spies we're using since we need to preserve
    // the state of `chrome.runtime.onMessage.addListener` for invoking
    // the core functionality of background.ts.
    chrome.tabs.sendMessage.reset();
    chrome.runtime.sendMessage.reset();
  });

  afterEach(function () {
    sinon.restore();
  });

  describe('when sent enable? message', function () {
    it('should send "enable" message to tab', async function () {
      rcxMain.enabled = true;

      await sendMessageToBackground({ request: { type: 'enable?' } });

      expect(chrome.tabs.sendMessage).to.have.been.calledWithMatch(
        /* tabId= */ sinon.match.any,
        {
          type: 'enable',
        }
      );
    });

    it('should respond to the same tab it received a message from', async function () {
      rcxMain.enabled = true;
      const tabId = 10;

      await sendMessageToBackground({ tabId, request: { type: 'enable?' } });

      expect(chrome.tabs.sendMessage).to.have.been.calledWithMatch(
        tabId,
        /* message= */ sinon.match.any
      );
    });

    it('should throw an error if sender.tab is undefined', async function () {
      await expect(
        sendMessageToBackground({
          tabId: null,
          request: { type: 'enable?' },
        })
      ).to.be.rejectedWith(TypeError, 'sender.tab is always defined here.');
    });

    it('should send config in message to tab', async function () {
      rcxMain.enabled = true;
      rcxMain.config = { maxDictEntries: 3 } as Config;

      await sendMessageToBackground({ request: { type: 'enable?' } });

      expect(chrome.tabs.sendMessage).to.have.been.calledWithMatch(
        /* tabId= */ sinon.match.any,
        { config: rcxMain.config }
      );
    });
  });

  describe('when sent xsearch message', function () {
    it('should call response callback with the value returned by rcxMain.search', async function () {
      const request = { type: 'xsearch', text: 'testXsearch' };
      sinon
        .stub(rcxMain, 'search')
        .withArgs(request.text)
        .returns({ matchLen: 4 } as DictEntryData);
      const response = sinon.spy();

      await sendMessageToBackground({
        request,
        responseCallback: response,
      });

      expect(response).to.have.been.calledWithMatch({ matchLen: 4 });
    });

    it('should not call rcxMain.search if request.text is an empty string', async function () {
      const searchStub = sinon.stub(rcxMain, 'search');

      await sendMessageToBackground({
        request: { type: 'xsearch', text: '' },
      });

      expect(searchStub).to.not.have.been.called;
    });
  });

  describe('when sent searchWords message', function () {
    it('responds with one rendered result per dictionary match', async function () {
      const entry = {
        data: [{ entry: 'a' }, { entry: 'b' }],
        hasMore: true,
      } as DictEntryData;
      const wordSearch = sinon.stub(rcxMain.dict, 'wordSearch').returns(entry);
      sinon
        .stub(rcxMain.dict, 'makeHtml')
        .callsFake((e) => `<b>${e!.data[0].entry}</b>`);
      const response = sinon.spy();

      await sendMessageToBackground({
        request: { type: 'searchWords', text: '日本' },
        responseCallback: response,
      });

      expect(wordSearch).to.have.been.calledWith('日本', 20);
      expect(response).to.have.been.calledWith({
        results: ['<b>a</b>', '<b>b</b>'],
      });
    });

    it('responds with no results when nothing matches or text is empty', async function () {
      const wordSearch = sinon.stub(rcxMain.dict, 'wordSearch').returns(null);
      const response = sinon.spy();

      await sendMessageToBackground({
        request: { type: 'searchWords', text: 'zzz' },
        responseCallback: response,
      });
      await sendMessageToBackground({
        request: { type: 'searchWords', text: '' },
        responseCallback: response,
      });

      expect(response).to.have.always.been.calledWith({ results: [] });
      expect(wordSearch).to.have.been.calledOnce;
    });
  });

  describe('when sent makeHtml message', function () {
    it('should call response callback with the result of rcxMain.dict.makeHtml', async function () {
      const request = {
        type: 'makehtml',
        entry: { matchLen: 2 } as DictEntryData,
      };
      sinon
        .stub(rcxMain.dict, 'makeHtml')
        .withArgs(request.entry)
        .returns('myTestHtml');
      const response = sinon.spy();

      await sendMessageToBackground({
        request,
        responseCallback: response,
      });

      expect(response).to.be.calledWithMatch('myTestHtml');
    });
  });

  describe('when sent switchOnlyReading message', function () {
    it('should toggle the config value of onlyReading in chrome.storage.sync', async function () {
      const request = { type: 'switchOnlyReading' };
      rcxMain.config = { onlyreading: false } as Config;

      await sendMessageToBackground({ request });

      expect(chrome.storage.sync.set).to.be.calledWith({ onlyreading: true });
    });
  });

  describe('when sent unhandled message', function () {
    it('should log informational message with request', async function () {
      const logger = sinon.stub(console, 'log');
      const request = {
        type: 'noMatch',
      };

      await sendMessageToBackground({ request });

      expect(logger).to.be.calledWithMatch(sinon.match('Unknown background'));
      expect(logger).to.be.calledWithMatch(sinon.match(request));
      logger.restore();
    });
  });
});

type Payload = {
  tabId?: number | null;
  request: object;
  responseCallback?: (response: unknown) => void;
};

async function sendMessageToBackground({
  tabId = 0,
  request = {},
  responseCallback = () => {
    // Do nothing by default.
  },
}: Payload): Promise<void> {
  // Allow a null tabId to denote it should be undefined (for testing error cases);
  const sender = { tab: tabId !== null ? { id: tabId } : undefined };

  // In background.ts, a promise is passed to `addListener` so we can await it here.
  // eslint-disable-next-line @typescript-eslint/await-thenable
  await chrome.runtime.onMessage.addListener.yield(
    request,
    sender,
    responseCallback
  );
  await onMessagePromiseHolder.onMessagePromise;
  return;
}
