import { expect } from 'chai';
import chrome from 'sinon-chrome';

import { Config } from '../configuration';
import { DictEntryData } from '../data';
import { TestOnlyRcxContent } from '../rikaicontent';

describe('Selection lookup', function () {
  let content: InstanceType<typeof TestOnlyRcxContent>;
  let pageText: HTMLSpanElement;

  beforeEach(function () {
    chrome.reset();
    chrome.runtime.getURL.returnsArg(0);
    content = new TestOnlyRcxContent();
    content.enableTab({
      maxDictEntries: 7,
      popupcolor: 'blue',
      popupLocation: 0,
    } as Config);
    pageText = document.createElement('span');
    pageText.textContent = '前日本語後 English 食べましたー';
    document.body.append(pageText);
  });

  afterEach(function () {
    content.disableTab();
    window.getSelection()!.removeAllRanges();
    pageText.remove();
  });

  function mouse(
    type: string,
    target: EventTarget = pageText,
    init: MouseEventInit = {}
  ) {
    target.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        composed: true,
        button: 0,
        ...init,
      })
    );
  }

  function select(start: number, end: number) {
    window
      .getSelection()!
      .setBaseAndExtent(pageText.firstChild!, start, pageText.firstChild!, end);
  }

  function searchCalls() {
    return chrome.runtime.sendMessage
      .getCalls()
      .filter((call) => call.args[0].type === 'xsearch');
  }

  function popup() {
    return document
      .getElementById('rikaichan-window')
      ?.shadowRoot?.getElementById('rikaikun-shadow');
  }

  function replyToSearch(index: number) {
    const reply = searchCalls()[index].args[1] as (
      entry: DictEntryData
    ) => void;
    reply({ data: [], matchLen: 1 } as unknown as DictEntryData);
    const htmlReply = chrome.runtime.sendMessage.lastCall.args[1] as (
      html: string
    ) => void;
    return htmlReply;
  }

  it('looks up only the selected text and only after primary mouse release', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mousemove');
    document.dispatchEvent(new Event('selectionchange'));
    expect(searchCalls()).to.have.length(0);
    mouse('mouseup');
    expect(
      searchCalls().map((call) => call.args[0].text as string)
    ).to.deep.equal(['日本語']);
  });

  it('ignores hover, collapsed selections, and English selections', function () {
    mouse('mousemove');
    mouse('mousedown');
    mouse('mouseup');
    mouse('mousedown');
    select(6, 13);
    mouse('mouseup');
    expect(searchCalls()).to.have.length(0);
  });

  it('looks up the Japanese long-vowel mark on its own', function () {
    mouse('mousedown');
    select(19, 20);
    mouse('mouseup');
    expect(
      searchCalls().map((call) => call.args[0].text as string)
    ).to.deep.equal(['ー']);
  });

  it('does not repeat a lookup for duplicate completion signals', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    mouse('dblclick');
    expect(searchCalls()).to.have.length(1);
  });

  it('looks up a double-clicked word again after dismissal left it selected', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    replyToSearch(0)('<span>Japanese language</span>');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    mouse('mousedown');
    mouse('mouseup');
    expect(searchCalls()).to.have.length(1);
    mouse('mousedown', pageText, { detail: 2 });
    mouse('mouseup', pageText, { detail: 2 });
    expect(searchCalls()).to.have.length(2);
  });

  it('does not skip leading English to find a Japanese match', function () {
    mouse('mousedown');
    select(6, 19);
    mouse('mouseup');
    expect(searchCalls()[0].args[0].text).to.equal('English 食べました');
  });

  it('skips leading whitespace the same way hover lookup did', function () {
    mouse('mousedown');
    select(13, 19);
    mouse('mouseup');
    expect(searchCalls()[0].args[0].text).to.equal('食べました');
  });

  it('looks up the selected part of a text field without changing it', function () {
    const field = document.createElement('textarea');
    pageText.append(field);
    field.value = '前食べました後';
    field.focus();
    mouse('mousedown', field);
    field.setSelectionRange(1, 6);
    mouse('mouseup', field);
    expect(searchCalls()[0].args[0].text).to.equal('食べました');
    replyToSearch(0)('<span>to eat</span>');
    expect(field.selectionStart).to.equal(1);
    expect(field.selectionEnd).to.equal(6);
  });

  it('does not let old HTML replace a newer selection result', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    const first = replyToSearch(0);
    mouse('mousedown');
    select(14, 19);
    mouse('mouseup');
    replyToSearch(1)('<span>to eat</span>');
    first('<span>Japanese language</span>');
    expect(popup()?.textContent).to.include('to eat');
    expect(popup()?.textContent).not.to.include('Japanese language');
  });

  it('preserves the page selection when opening the popup and moving the cursor', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    replyToSearch(0)('<span>Japanese language</span>');
    mouse('mousemove', document.body);
    expect(popup()?.style.display).not.to.equal('none');
    expect(window.getSelection()!.toString()).to.equal('日本語');
  });

  it('dismisses on Escape even when the result is still pending', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    const reply = replyToSearch(0);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    reply('<span>Japanese language</span>');
    expect(popup()).to.equal(undefined);
    expect(window.getSelection()!.toString()).to.equal('日本語');
  });

  it('dismisses when the page selection is cleared', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    replyToSearch(0)('<span>Japanese language</span>');
    window.getSelection()!.removeAllRanges();
    document.dispatchEvent(new Event('selectionchange'));
    expect(popup()?.style.display).to.equal('none');
  });

  it('dismisses when focus moves out of the frame without clearing its highlight', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    replyToSearch(0)('<span>Japanese language</span>');
    window.dispatchEvent(new FocusEvent('blur'));
    expect(popup()?.style.display).to.equal('none');
    expect(window.getSelection()!.toString()).to.equal('日本語');
  });

  it('positions relative to the viewport when the page body is positioned', function () {
    const oldStyle = document.body.style.cssText;
    document.body.style.cssText = 'position: relative; margin: 100px';
    try {
      mouse('mousedown');
      select(1, 4);
      mouse('mouseup');
      replyToSearch(0)('<span>Japanese language</span>');
      const range = window
        .getSelection()!
        .getRangeAt(0)
        .getBoundingClientRect();
      const card = popup()!.getBoundingClientRect();
      expect(card.left).to.be.closeTo(range.left, 1);
      expect(card.top).to.be.closeTo(range.bottom + 6, 1);
    } finally {
      document.body.style.cssText = oldStyle;
    }
  });

  it('keeps the popup open on an inside press and dismisses on an outside press', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    replyToSearch(0)('<span>Japanese language</span>');
    mouse('mousedown', popup()!);
    mouse('mouseup', popup()!);
    expect(popup()?.style.display).not.to.equal('none');
    mouse('mousedown', document.body);
    expect(popup()?.style.display).to.equal('none');
  });

  it('copies the displayed entry from the popup without clearing the highlight', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    replyToSearch(0)('<span>Japanese language</span>');
    const button = popup()!.querySelector<HTMLButtonElement>('button')!;
    button.click();
    expect(chrome.runtime.sendMessage.lastCall.args[0].type).to.equal(
      'copyToClip'
    );
    expect(popup()?.textContent).to.include('Japanese language');
    expect(window.getSelection()!.toString()).to.equal('日本語');
  });

  it('does not reopen after the extension is disabled', function () {
    mouse('mousedown');
    select(1, 4);
    mouse('mouseup');
    const reply = replyToSearch(0);
    content.disableTab();
    reply('<span>Japanese language</span>');
    mouse('mousedown');
    mouse('mouseup');
    expect(popup()).to.equal(undefined);
    expect(searchCalls()).to.have.length(1);
  });
});
