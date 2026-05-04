import { describe, expect, it } from 'vitest';
import {
    collectPaths,
    deepEqual,
    deepGet,
    deepMerge,
    deepSet,
    getAncestorPaths,
    hasAnyError,
    parsePath,
} from '../utils.js';

describe('parsePath', () => {
    it('splits dot-separated path', () => {
        expect(parsePath('a.b.c')).toEqual(['a', 'b', 'c']);
    });

    it('handles single segment', () => {
        expect(parsePath('name')).toEqual(['name']);
    });

});

describe('deepGet', () => {
    it('gets a top-level value', () => {
        expect(deepGet({ name: 'Alice' }, 'name')).toBe('Alice');
    });

    it('gets a nested value', () => {
        expect(deepGet({ a: { b: { c: 42 } } }, 'a.b.c')).toBe(42);
    });

    it('returns undefined for missing key', () => {
        expect(deepGet({ a: 1 }, 'b')).toBeUndefined();
    });

    it('returns undefined when path traverses non-object', () => {
        expect(deepGet({ a: 42 }, 'a.b')).toBeUndefined();
    });

    it('gets value from array via index', () => {
        expect(deepGet({ items: ['x', 'y'] }, 'items.1')).toBe('y');
    });
});

describe('deepSet', () => {
    it('sets a top-level value', () => {
        expect(deepSet({ name: 'Alice' }, 'name', 'Bob')).toEqual({ name: 'Bob' });
    });

    it('sets a nested value', () => {
        expect(deepSet({ a: { b: 1 } }, 'a.b', 99)).toEqual({ a: { b: 99 } });
    });

    it('creates intermediate objects for missing path', () => {
        expect(deepSet({} as { a: { b: number } }, 'a.b', 5)).toEqual({ a: { b: 5 } });
    });

    it('sets value inside an array', () => {
        const result = deepSet({ items: ['a', 'b', 'c'] }, 'items.1', 'x');
        expect(result).toEqual({ items: ['a', 'x', 'c'] });
    });

    it('does not mutate the original array', () => {
        const original = { items: ['a', 'b'] };
        const result = deepSet(original, 'items.0', 'z');
        expect(original.items[0]).toBe('a');
        expect(result.items[0]).toBe('z');
    });

    it('replaces non-plain-object with new object when path continues', () => {
        const result = deepSet({ a: 42 } as Record<string, unknown>, 'b.c', 1);
        expect(result).toEqual({ a: 42, b: { c: 1 } });
    });


});

describe('deepEqual', () => {
    it('returns true for identical primitives', () => {
        expect(deepEqual(1, 1)).toBe(true);
        expect(deepEqual('a', 'a')).toBe(true);
    });

    it('returns false for different primitives', () => {
        expect(deepEqual(1, 2)).toBe(false);
    });

    it('returns true for same reference', () => {
        const obj = { x: 1 };
        expect(deepEqual(obj, obj)).toBe(true);
    });

    it('returns false when one side is null', () => {
        expect(deepEqual(null, {})).toBe(false);
        expect(deepEqual({}, null)).toBe(false);
    });

    it('returns false when types differ', () => {
        expect(deepEqual(1, '1')).toBe(false);
    });

    it('returns false when one is array and other is not', () => {
        expect(deepEqual([], {})).toBe(false);
    });

    it('returns true for deeply equal objects', () => {
        expect(deepEqual({ a: { b: 1 } }, { a: { b: 1 } })).toBe(true);
    });

    it('returns false for objects with different key count', () => {
        expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    });

    it('returns false for objects with different keys', () => {
        expect(deepEqual({ a: 1 }, { b: 1 })).toBe(false);
    });

    it('returns true for equal arrays', () => {
        expect(deepEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    });

    it('returns false for arrays with different elements', () => {
        expect(deepEqual([1, 2], [1, 3])).toBe(false);
    });
});

describe('deepMerge', () => {
    it('merges flat objects', () => {
        expect(deepMerge({ a: 1, b: 2 }, { b: 99 })).toEqual({ a: 1, b: 99 });
    });

    it('deep-merges nested plain objects', () => {
        expect(deepMerge({ a: { x: 1, y: 2 } }, { a: { y: 99 } })).toEqual({
            a: { x: 1, y: 99 },
        });
    });

    it('replaces arrays entirely (no deep merge)', () => {
        expect(deepMerge({ items: [1, 2, 3] }, { items: [9] } as never)).toEqual({
            items: [9],
        });
    });

    it('returns source directly when source is not a plain object', () => {
        expect(deepMerge({ a: 1 }, 42 as never)).toBe(42);
    });
});

describe('getAncestorPaths', () => {
    it('returns only the path itself for single segment', () => {
        expect(getAncestorPaths('name')).toEqual(['name']);
    });

    it('returns path and all ancestors for nested path', () => {
        expect(getAncestorPaths('a.b.c')).toEqual(['a.b.c', 'a.b', 'a']);
    });
});

describe('hasAnyError', () => {
    it('returns false for non-object input', () => {
        expect(hasAnyError('string')).toBe(false);
        expect(hasAnyError(null)).toBe(false);
        expect(hasAnyError(undefined)).toBe(false);
    });

    it('returns false for empty object', () => {
        expect(hasAnyError({})).toBe(false);
    });

    it('returns false for empty string value', () => {
        expect(hasAnyError({ name: '' })).toBe(false);
    });

    it('returns true for non-empty string error', () => {
        expect(hasAnyError({ name: 'required' })).toBe(true);
    });

    it('returns true for deeply nested error', () => {
        expect(hasAnyError({ a: { b: { c: 'error' } } })).toBe(true);
    });

    it('returns false for nested object with no errors', () => {
        expect(hasAnyError({ a: { b: {} } })).toBe(false);
    });
});

describe('collectPaths', () => {
    it('collects top-level keys', () => {
        expect(collectPaths({ a: 1, b: 2 })).toEqual(['a', 'b']);
    });

    it('collects nested keys as dot-paths', () => {
        expect(collectPaths({ a: { b: 1, c: 2 } })).toEqual(['a.b', 'a.c']);
    });

    it('does not recurse into arrays (treats as leaf)', () => {
        expect(collectPaths({ items: [1, 2] })).toEqual(['items']);
    });

    it('handles empty object', () => {
        expect(collectPaths({})).toEqual([]);
    });
});
