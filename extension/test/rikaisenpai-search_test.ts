import { expect, use } from 'chai';
import sinonChai from 'sinon-chai';
import chrome from 'sinon-chrome';

import { TestOnlySearchOverlay as overlay } from '../rikaisenpai-search';

use(sinonChai);

describe('RikaiSenpai Search overlay', function () {
  let pageInput: HTMLInputElement;

  beforeEach(function () {
    chrome.reset();
    pageInput = document.createElement('input');
    document.body.append(pageInput);
    pageInput.focus();
  });

  afterEach(function () {
    overlay.close();
    pageInput.remove();
  });

  function press(
    init: KeyboardEventInit,
    target: EventTarget = window
  ): KeyboardEvent {
    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      composed: true,
      ...init,
    });
    target.dispatchEvent(event);
    return event;
  }

  const ctrlK = { key: 'k', ctrlKey: true };

  function host() {
    return document.getElementById('rikaisenpai-search-host');
  }
  function query() {
    return host()!.shadowRoot!.getElementById('query') as HTMLInputElement;
  }
  function typeQuery(text: string) {
    query().value = text;
    query().dispatchEvent(new Event('input'));
  }
  function reply(response: unknown) {
    (chrome.runtime.sendMessage.lastCall.args[1] as (r: unknown) => void)(
      response
    );
  }

  it('opens on Ctrl+K with the search bar focused and closes on the next Ctrl+K', function () {
    const event = press(ctrlK);

    expect(event.defaultPrevented).to.equal(true);
    expect(host()).to.not.equal(null);
    expect(host()!.shadowRoot!.activeElement).to.equal(query());

    press(ctrlK);

    expect(host()).to.equal(null);
  });

  it('closes with Ctrl+K pressed from inside the search bar and restores focus', function () {
    press(ctrlK);
    press(ctrlK, query());

    expect(host()).to.equal(null);
    expect(document.activeElement).to.equal(pageInput);
  });

  it('ignores K without Ctrl or with other modifiers', function () {
    press({ key: 'k' });
    press({ key: 'k', ctrlKey: true, shiftKey: true });
    press({ key: 'k', metaKey: true });

    expect(host()).to.equal(null);
  });

  it('gives focus back to the page on Enter and keeps the overlay open', function () {
    press(ctrlK);
    press({ key: 'Enter' }, query());

    expect(document.activeElement).to.equal(pageInput);
    expect(host()).to.not.equal(null);
  });

  it('does not treat Enter during IME composition as submit', function () {
    press(ctrlK);
    press({ key: 'Enter', isComposing: true }, query());

    expect(host()!.shadowRoot!.activeElement).to.equal(query());
  });

  it('hides keystrokes typed in the overlay from the page', function () {
    press(ctrlK);
    let pageSaw = false;
    const listener = () => (pageSaw = true);
    document.body.addEventListener('keydown', listener);

    press({ key: 'a' }, query());

    document.body.removeEventListener('keydown', listener);
    expect(pageSaw).to.equal(false);
  });

  it('searches as the user types and renders each result', function () {
    press(ctrlK);
    typeQuery(' 日本 ');

    expect(chrome.runtime.sendMessage).to.have.been.calledWithMatch({
      type: 'searchWords',
      text: '日本',
    });

    reply({ results: ['<span class="w-kanji">日本</span>', '<span>b</span>'] });

    const results = host()!.shadowRoot!.querySelectorAll('.result');
    expect(results).to.have.length(2);
    expect(results[0].textContent).to.equal('日本');
  });

  it('shows a message when nothing matches and clears when emptied', function () {
    press(ctrlK);
    typeQuery('zzz');
    reply({ results: [] });

    expect(host()!.shadowRoot!.getElementById('results')!.textContent).to.equal(
      'No results'
    );

    typeQuery('');

    expect(
      host()!.shadowRoot!.getElementById('results')!.childElementCount
    ).to.equal(0);
  });

  it('drops responses to superseded queries', function () {
    press(ctrlK);
    typeQuery('日');
    const first = chrome.runtime.sendMessage.lastCall.args[1] as (
      r: unknown
    ) => void;
    typeQuery('日本');
    reply({ results: ['<span>new</span>'] });
    first({ results: ['<span>stale</span>'] });

    expect(host()!.shadowRoot!.getElementById('results')!.textContent).to.equal(
      'new'
    );
  });

  it('explains when the background does not answer', function () {
    press(ctrlK);
    typeQuery('日本');
    chrome.runtime.lastError = { message: 'port closed' };
    reply(undefined);
    delete (chrome.runtime as { lastError?: unknown }).lastError;

    expect(host()!.shadowRoot!.getElementById('results')!.textContent).to.match(
      /Could not reach/
    );
  });

  it('explains when sending the message throws', function () {
    press(ctrlK);
    chrome.runtime.sendMessage.throws(
      new Error('Extension context invalidated.')
    );
    typeQuery('日本');

    expect(host()!.shadowRoot!.getElementById('results')!.textContent).to.match(
      /Could not reach/
    );
  });
});
