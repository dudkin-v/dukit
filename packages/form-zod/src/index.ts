import type { ZodType } from 'zod';
import type { FormErrors, MaybePromise } from '@dukit/form-core';

function setNestedError(
    errors: Record<string | number, unknown>,
    path: (string | number)[],
    message: string,
): void {
    const [head, ...tail] = path;

    if (head === undefined) {
        return;
    }

    if (tail.length === 0) {
        if (errors[head] === undefined) {
            errors[head] = message;
        }

        return;
    }

    if (typeof errors[head] !== 'object' || errors[head] === null) {
        errors[head] = typeof tail[0] === 'number' ? [] : {};
    }

    setNestedError(errors[head] as Record<string | number, unknown>, tail, message);
}

export function zodValidator<T extends object>(
    schema: ZodType<T>,
): (values: T) => MaybePromise<FormErrors<T>> {
    return async (values: T): Promise<FormErrors<T>> => {
        const result = await schema.safeParseAsync(values);

        if (result.success) {
            return {} as FormErrors<T>;
        }

        const errors: Record<string | number, unknown> = {};

        for (const issue of result.error.issues) {
            if (issue.path.length > 0) {
                setNestedError(errors, issue.path, issue.message);
            }
        }

        return errors as FormErrors<T>;
    };
}
