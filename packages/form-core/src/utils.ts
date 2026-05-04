function isObject(val: unknown): val is object {
    return val != null && typeof val === 'object';
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
    return isObject(val) && !Array.isArray(val);
}

export function parsePath(path: string): string[] {
    return path.split('.');
}

export function deepGet(object: unknown, path: string): unknown {
    const segments = parsePath(path);
    let current = object;

    for (const key of segments) {
        if (!isObject(current)) {
            return undefined;
        }

        current = (current as Record<string, unknown>)[key];
    }

    return current;
}

function setIn(object: unknown, keys: string[], value: unknown): unknown {
    if (keys.length === 0) {
        return value;
    }

    const [head, ...tail] = keys as [string, ...string[]];

    if (Array.isArray(object)) {
        const index = Number(head);
        const arr = [...object];
        arr[index] = setIn(arr[index], tail, value);
        return arr;
    }

    const current = isPlainObject(object) ? object : {};

    return {
        ...current,
        [head]: setIn(current[head], tail, value),
    };
}

export function deepSet<T>(object: T, path: string, value: unknown): T {
    const segments = parsePath(path);
    return setIn(object, segments, value) as T;
}

export function deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) {
        return true;
    }

    if (a == null || b == null) {
        return false;
    }

    if (typeof a !== 'object' || typeof b !== 'object') {
        return false;
    }

    if (Array.isArray(a) !== Array.isArray(b)) {
        return false;
    }

    const keysA = Object.keys(a as object);
    const keysB = Object.keys(b as object);

    if (keysA.length !== keysB.length) {
        return false;
    }

    for (const key of keysA) {
        if (!Object.prototype.hasOwnProperty.call(b, key)) {
            return false;
        }

        if (!deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) {
            return false;
        }
    }

    return true;
}

export function deepMerge<T>(target: T, source: Partial<T>): T {
    if (!isPlainObject(source)) {
        return source as T;
    }

    const result = { ...(target as object) } as Record<string, unknown>;

    for (const key of Object.keys(source)) {
        const srcVal = (source as Record<string, unknown>)[key];
        const tgtVal = (target as Record<string, unknown>)[key];

        if (isPlainObject(srcVal) && isPlainObject(tgtVal)) {
            result[key] = deepMerge(tgtVal, srcVal as Partial<typeof tgtVal>);
        } else {
            result[key] = srcVal;
        }
    }

    return result as T;
}

export function getAncestorPaths(path: string): string[] {
    const result: string[] = [path];
    const segments = parsePath(path);

    for (let i = segments.length - 1; i > 0; i--) {
        result.push(segments.slice(0, i).join('.'));
    }

    return result;
}

export function hasAnyError(errors: unknown): boolean {
    if (!isObject(errors)) {
        return false;
    }

    for (const val of Object.values(errors as object)) {
        if (typeof val === 'string' && val.length > 0) {
            return true;
        }

        if (isObject(val) && hasAnyError(val)) {
            return true;
        }
    }

    return false;
}

export function collectPaths(obj: Record<string, unknown>, prefix = ''): string[] {
    const paths: string[] = [];

    for (const key of Object.keys(obj)) {
        const fullPath = prefix ? `${prefix}.${key}` : key;
        const val = obj[key];

        if (isPlainObject(val)) {
            paths.push(...collectPaths(val, fullPath));
        } else {
            paths.push(fullPath);
        }
    }

    return paths;
}
