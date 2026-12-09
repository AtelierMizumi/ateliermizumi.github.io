import { describe, expect, it } from 'vitest';
import { shouldAllowNativeContextMenu } from '../src/scripts/smart-nav';

describe('smart right-click navigation', () => {
  it('allows native context menu when Shift is held or user has selected text', () => {
    expect(shouldAllowNativeContextMenu({ shiftKey: true, selectionText: '', tagName: 'DIV', inAllowedSelector: false })).toBe(true);
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: 'ATmega32U4', tagName: 'P', inAllowedSelector: false })).toBe(true);
  });

  it('allows native context menu on code blocks, inputs, images, and external links', () => {
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: '', tagName: 'CODE', inAllowedSelector: true })).toBe(true);
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: '', tagName: 'PRE', inAllowedSelector: true })).toBe(true);
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: '', tagName: 'INPUT', inAllowedSelector: true })).toBe(true);
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: '', tagName: 'IMG', inAllowedSelector: true })).toBe(true);
  });

  it('triggers Smart Back on neutral page backgrounds, menus, cards, and internal surfaces', () => {
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: '', tagName: 'DIV', inAllowedSelector: false })).toBe(false);
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: '', tagName: 'SECTION', inAllowedSelector: false })).toBe(false);
    expect(shouldAllowNativeContextMenu({ shiftKey: false, selectionText: '   ', tagName: 'A', inAllowedSelector: false })).toBe(false);
  });
});
