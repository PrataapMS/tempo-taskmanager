import { describe, expect, it } from 'vitest';
import {
  findByName,
  formatToken,
  parseQuickAdd,
  removeToken,
  replaceToken,
  titleWithout,
  tokenPriority,
} from './quick-add';

const kinds = (text: string) => parseQuickAdd(text).tokens.map((t) => `${t.kind}:${t.value}`);

describe('parseQuickAdd', () => {
  it('returns the line as the title when nothing is tagged', () => {
    expect(parseQuickAdd('Buy milk')).toEqual({ title: 'Buy milk', tokens: [] });
    expect(parseQuickAdd('')).toEqual({ title: '', tokens: [] });
  });

  it('finds a project, a label and a priority with their ranges', () => {
    const { title, tokens } = parseQuickAdd('Call mum #Home @phone !1');
    expect(title).toBe('Call mum');
    expect(tokens).toEqual([
      { kind: 'project', value: 'Home', start: 9, end: 14 },
      { kind: 'label', value: 'phone', start: 15, end: 21 },
      { kind: 'priority', value: '1', start: 22, end: 24 },
    ]);
  });

  it('reads every label', () => {
    expect(kinds('Plan trip @travel @fun @"to do"')).toEqual(['label:travel', 'label:fun', 'label:to do']);
  });

  it('finds tokens at the start and in the middle of the sentence', () => {
    const { title, tokens } = parseQuickAdd('#Work Send the @report to Sam !2 today');
    expect(tokens.map((t) => t.value)).toEqual(['Work', 'report', '2']);
    expect(title).toBe('Send the to Sam today');
  });

  it('reads all four priorities and ignores other digits', () => {
    expect(kinds('a !1')).toEqual(['priority:1']);
    expect(kinds('a !4')).toEqual(['priority:4']);
    expect(kinds('a !0 !5 !12 !1a')).toEqual([]);
    expect(parseQuickAdd('a !5').title).toBe('a !5');
  });

  it('leaves an exclamation mark in a sentence alone', () => {
    expect(parseQuickAdd('Buy milk!').title).toBe('Buy milk!');
    expect(parseQuickAdd('Wow !! nice').tokens).toEqual([]);
  });

  it('ends a name at punctuation', () => {
    expect(kinds('Email #work, then @home; and !1.')).toEqual(['project:work', 'label:home', 'priority:1']);
    expect(parseQuickAdd('Ask (@bob) now').tokens).toEqual([]);
    expect(parseQuickAdd('Email #work, now').title).toBe('Email , now');
  });

  it('allows digits, underscores, hyphens and non-latin letters in names', () => {
    expect(kinds('x #q4-plan @to_read @café #日本')).toEqual([
      'project:q4-plan',
      'label:to_read',
      'label:café',
      'project:日本',
    ]);
  });

  it('reads a quoted name with spaces', () => {
    const { title, tokens } = parseQuickAdd('Fix tap #"Home chores" soon');
    expect(tokens).toEqual([{ kind: 'project', value: 'Home chores', start: 8, end: 22 }]);
    expect(title).toBe('Fix tap soon');
  });

  it('ignores a marker with no name or an empty quote', () => {
    expect(parseQuickAdd('a # b @ c #"" d').tokens).toEqual([]);
    expect(parseQuickAdd('a # b @ c #"" d').title).toBe('a # b @ c #"" d');
  });

  it('ignores a marker glued to a word', () => {
    expect(parseQuickAdd('mail a@b.com about C#').tokens).toEqual([]);
    expect(parseQuickAdd('issue#12 and wow!1').tokens).toEqual([]);
  });

  it('lets a backslash keep a marker as text', () => {
    const { title, tokens } = parseQuickAdd('Learn \\#hashtags and \\@mentions \\!1');
    expect(tokens).toEqual([]);
    expect(title).toBe('Learn #hashtags and @mentions !1');
  });

  it('keeps unknown-looking tokens, since the caller decides what exists', () => {
    expect(kinds('Pay rent #Nowhere')).toEqual(['project:Nowhere']);
  });

  it('handles a line with only tokens', () => {
    expect(parseQuickAdd('#Work !1').title).toBe('');
  });

  it('does not read due dates or durations (iteration 2)', () => {
    expect(parseQuickAdd('Call bank tomorrow 5pm for 30m').tokens).toEqual([]);
  });
});

describe('titleWithout', () => {
  it('removes only the tokens given', () => {
    const { tokens } = parseQuickAdd('Buy milk #Home @shop');
    expect(titleWithout('Buy milk #Home @shop', [tokens[1]!])).toBe('Buy milk #Home');
  });
});

describe('editing a token', () => {
  const text = 'Buy milk #Hme and eggs !3';
  const { tokens } = parseQuickAdd(text);

  it('replaces the token text', () => {
    expect(replaceToken(text, tokens[0]!, 'Home')).toBe('Buy milk #Home and eggs !3');
    expect(replaceToken(text, tokens[0]!, 'Home chores')).toBe('Buy milk #"Home chores" and eggs !3');
    expect(replaceToken(text, tokens[1]!, '1')).toBe('Buy milk #Hme and eggs !1');
  });

  it('removes the token and the extra space', () => {
    expect(removeToken(text, tokens[0]!)).toBe('Buy milk and eggs !3');
    expect(removeToken(text, tokens[1]!)).toBe('Buy milk #Hme and eggs');
    expect(removeToken('#a b', parseQuickAdd('#a b').tokens[0]!)).toBe('b');
  });

  it('round-trips a formatted token through the parser', () => {
    for (const name of ['Home', 'Home chores', 'q4-plan', 'a"b']) {
      const [token] = parseQuickAdd(formatToken('label', name)).tokens;
      expect(token?.value).toBe(name.replaceAll('"', ''));
    }
  });
});

describe('tokenPriority', () => {
  it('maps !1 to P1 and so on', () => {
    expect(parseQuickAdd('a !2').tokens.map(tokenPriority)).toEqual([2]);
  });
});

describe('findByName', () => {
  it('ignores case and accents', () => {
    const items = [{ name: 'Café' }, { name: 'Home' }];
    expect(findByName(items, 'cafe')).toBe(items[0]);
    expect(findByName(items, 'HOME')).toBe(items[1]);
    expect(findByName(items, 'work')).toBeUndefined();
  });
});
