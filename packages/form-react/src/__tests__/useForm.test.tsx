// @vitest-environment happy-dom
import { renderHook, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useForm } from '../useForm.js';

type Values = { name: string; age: number };
const initial: Values = { name: 'Alice', age: 30 };

describe('useForm', () => {
    it('creates a store with initial values', () => {
        const { result } = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        );
        expect(result.current.getValues()).toEqual(initial);
    });

    it('returns the same store instance across re-renders', () => {
        const { result, rerender } = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        );
        const first = result.current;
        rerender();
        expect(result.current).toBe(first);
    });

    it('onSubmit calls submit', async () => {
        const onSubmit = vi.fn();
        const { result } = renderHook(() => useForm({ initialValues: initial, onSubmit }));
        await act(async () => result.current.onSubmit());
        expect(onSubmit).toHaveBeenCalledWith(initial);
    });

    it('onSubmit calls preventDefault on event', async () => {
        const { result } = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        );
        const e = { preventDefault: vi.fn() } as never;
        await act(async () => result.current.onSubmit(e));
        expect(e.preventDefault).toHaveBeenCalled();
    });

    it('passes validateOn to the store', async () => {
        const validate = vi.fn().mockResolvedValue({});
        const { result } = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn(), validate, validateOn: 'change' }),
        );
        await act(async () => result.current.setValue('name', 'Bob'));
        expect(validate).toHaveBeenCalled();
    });

    describe('enableReinitialize', () => {
        it('does not reset on initialValues change by default', async () => {
            const { result, rerender } = renderHook(
                ({ initialValues }: { initialValues: Values }) =>
                    useForm({ initialValues, onSubmit: vi.fn() }),
                { initialProps: { initialValues: initial } },
            );
            act(() => result.current.setValue('name', 'Bob'));
            rerender({ initialValues: { name: 'Charlie', age: 99 } });
            await act(async () => {});
            expect(result.current.getValue('name')).toBe('Bob');
        });

        it('resets to new initialValues when enableReinitialize is true', async () => {
            const next: Values = { name: 'Bob', age: 25 };
            const { result, rerender } = renderHook(
                ({ initialValues }: { initialValues: Values }) =>
                    useForm({ initialValues, onSubmit: vi.fn(), enableReinitialize: true }),
                { initialProps: { initialValues: initial } },
            );
            rerender({ initialValues: next });
            await act(async () => {});
            expect(result.current.getValues()).toEqual(next);
        });

        it('clears dirty state and errors after reinitialize', async () => {
            const next: Values = { name: 'Bob', age: 25 };
            const { result, rerender } = renderHook(
                ({ initialValues }: { initialValues: Values }) =>
                    useForm({ initialValues, onSubmit: vi.fn(), enableReinitialize: true }),
                { initialProps: { initialValues: initial } },
            );
            act(() => {
                result.current.setValue('name', 'Dirty');
                result.current.setError('name', 'required');
            });
            rerender({ initialValues: next });
            await act(async () => {});
            expect(result.current.getMeta().isDirty).toBe(false);
            expect(result.current.getError('name')).toBeUndefined();
        });

        it('does not reset when initialValues reference is the same', async () => {
            const { result, rerender } = renderHook(() =>
                useForm({ initialValues: initial, onSubmit: vi.fn(), enableReinitialize: true }),
            );
            act(() => result.current.setValue('name', 'Bob'));
            rerender();
            await act(async () => {});
            expect(result.current.getValue('name')).toBe('Bob');
        });

        it('does not reset on mount even with enableReinitialize', async () => {
            const onSubmit = vi.fn();
            const { result } = renderHook(() =>
                useForm({ initialValues: initial, onSubmit, enableReinitialize: true }),
            );
            await act(async () => {});
            expect(result.current.getMeta().submitCount).toBe(0);
            expect(result.current.getValues()).toEqual(initial);
        });
    });
});
