import { expect, use } from 'chai';
import chaiLike from 'chai-like';
import chaiThings from 'chai-things';
import sinonChrome from 'sinon-chrome';

import { Config } from '../configuration';
import { RcxDict } from '../data';

// Extend chai-like to allow using regex for fuzzy string matching inside
// objects.
chaiLike.extend({
  match: function (object, expected) {
    return typeof object === 'string' && expected instanceof RegExp;
  },
  assert: function (object, expected) {
    return expected instanceof RegExp && expected.test(object);
  },
});

use(chaiLike);
use(chaiThings);

let rcxDict: RcxDict;

describe('data.ts', function () {
  // Increase timeout from 2000ms since data tests can take longer.
  // Make it relative to current timeout so config level changes are taken
  // into account. (ie browserstack)
  this.timeout(this.timeout() * 3);

  before(async function () {
    // stub sinon chrome getURL method to return the path it's given
    // Required to load dictionary files.
    sinonChrome.runtime.getURL.returnsArg(0);
    rcxDict = await RcxDict.create({} as Config);
  });

  describe('deinflect', function () {
    it('should include deinflections of length one or more', function () {
      expect(rcxDict.deinflect('です')).to.include.something.like({
        word: 'だ',
      });
    });

    it('should not include empty deinflections', function () {
      expect(rcxDict.deinflect('な')).to.not.include.something.like({
        word: '',
      });
    });
  });

  describe('wordSearch', function () {
    it('looks up a Japanese prefix and deinflects 食べました', function () {
      expect(rcxDict.wordSearch('日本語です')?.data).to.include.something.like({
        entry: /^日本語 /,
      });
      expect(rcxDict.wordSearch('食べました')?.data).to.include.something.like({
        entry: /^食べる /,
      });
    });

    it('does not skip leading English to search a later Japanese word', function () {
      expect(rcxDict.wordSearch('Word: 食べました')).to.equal(null);
    });

    it('should return results for deinflected copula', function () {
      expect(rcxDict.wordSearch('です')?.data).to.include.something.like({
        entry: /^だ .*/,
        reason: '&lt; polite',
      });
    });

    it('should not include copula deinflections for non-copula words', function () {
      expect(
        rcxDict.wordSearch('ぼんです')?.data
      ).to.not.include.something.like({ entry: /^凡打 .*/ });
    });

    it('should return results for words with punctuation', function () {
      expect(
        rcxDict.wordSearch('ＤＶＤ-ＲＯＭ')?.data
      ).to.include.something.like({ entry: /^ＤＶＤ-ＲＯＭ .*/ });
    });
  });

  describe('wordSearch input normalization', function () {
    it('skips skippable characters inside a word', function () {
      expect(
        rcxDict.wordSearch('い～ぬ可愛い')?.data
      ).to.include.something.like({ entry: /^イヌ/ });
    });

    it('combines semi-voiced half-width katakana', function () {
      expect(rcxDict.wordSearch('ｱｯﾌﾟﾙ可愛い')?.data).to.include.something.like(
        { entry: /^アップル/ }
      );
    });

    it('combines voiced half-width katakana', function () {
      expect(rcxDict.wordSearch('ﾊﾞﾄﾙ可愛い')?.data).to.include.something.like({
        entry: /^バトる/,
      });
    });

    it('reports how much of the input matched', function () {
      expect(rcxDict.wordSearch('食べました')?.matchLen).to.equal(5);
    });
  });

  describe('makeHtml', function () {
    let originalConfig: Config;

    beforeEach(function () {
      originalConfig = rcxDict.config;
      rcxDict.config = { maxDictEntries: 7, onlyreading: false };
    });

    afterEach(function () {
      rcxDict.config = originalConfig;
    });

    it('renders the word, reading and definition', function () {
      const html = rcxDict.makeHtml(rcxDict.wordSearch('日本語'));

      expect(html).to.contain('<span class="w-kanji">日本語</span>');
      expect(html).to.contain('<span class="w-kana">にほんご</span>');
      expect(html).to.contain('Japanese');
    });

    it('returns an empty string without an entry', function () {
      expect(rcxDict.makeHtml(null)).to.equal('');
    });
  });
});
