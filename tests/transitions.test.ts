import { describe, expect, it } from 'vitest';
import { isBackNavigation, routeDepth } from '../src/scripts/transitions';

describe('P3R navigation transitions depth hierarchy', () => {
  it('assigns semantic route depth levels across home, submenus, and articles', () => {
    expect(routeDepth('/')).toBe(0);
    expect(routeDepth('/index.html')).toBe(0);
    expect(routeDepth('/journal/')).toBe(1);
    expect(routeDepth('/projects/')).toBe(1);
    expect(routeDepth('/portfolio/')).toBe(1);
    expect(routeDepth('/music/')).toBe(1);
    expect(routeDepth('/config/')).toBe(1);
    expect(routeDepth('/posts/atelier6k-chiec-keypad-dau-tien/')).toBe(2);
    expect(routeDepth('/tags/kicad/')).toBe(2);
    expect(routeDepth('/categories/devlog/')).toBe(2);
  });

  it('classifies returning to shallower depth as back navigation', () => {
    expect(isBackNavigation('/posts/atelier6k-chiec-keypad-dau-tien/', '/journal/')).toBe(true);
    expect(isBackNavigation('/posts/atelier6k-chiec-keypad-dau-tien/', '/')).toBe(true);
    expect(isBackNavigation('/journal/', '/')).toBe(true);
    expect(isBackNavigation('/', '/journal/')).toBe(false);
    expect(isBackNavigation('/journal/', '/posts/atelier6k-chiec-keypad-dau-tien/')).toBe(false);
    expect(isBackNavigation('/journal/', '/projects/')).toBe(false);
  });
});
