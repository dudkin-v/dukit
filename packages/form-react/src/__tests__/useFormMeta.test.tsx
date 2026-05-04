// @vitest-environment happy-dom
import { renderHook, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useForm } from '../useForm.js';
import { useFormMeta } from '../useFormMeta.js';

type Values = { name: string };
const initial: Values = { name: '' };

describe('useFormMeta', () => {
    it('returns initial meta', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const { result } = renderHook(() => useFormMeta(form));
        expect(result.current.isDirty).toBe(false);
        expect(result.current.isSubmitting).toBe(false);
        expect(result.current.isValidating).toBe(false);
        expect(result.current.submitCount).toBe(0);
    });

    it('updates isDirty after setValue', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const { result } = renderHook(() => useFormMeta(form));
        act(() => form.setValue('name', 'Bob'));
        expect(result.current.isDirty).toBe(true);
    });

    it('reflects submitCount after submit', async () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const { result } = renderHook(() => useFormMeta(form));
        await act(async () => form.submit());
        expect(result.current.submitCount).toBe(1);
    });
});
