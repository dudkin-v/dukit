// @vitest-environment happy-dom
import { renderHook, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useForm } from '../useForm.js';
import { useFormSelector } from '../useFormSelector.js';

type Values = { name: string; age: number };
const initial: Values = { name: 'Alice', age: 30 };

describe('useFormSelector', () => {
    it('returns selected value from state', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const { result } = renderHook(() =>
            useFormSelector(form, (s) => s.values.name),
        );

        expect(result.current).toBe('Alice');
    });

    it('re-renders when selected value changes', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const { result } = renderHook(() =>
            useFormSelector(form, (s) => s.values.name),
        );

        act(() => form.setValue('name', 'Bob'));
        expect(result.current).toBe('Bob');
    });

    it('can select meta fields', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        const { result } = renderHook(() =>
            useFormSelector(form, (s) => s.meta.isDirty),
        );

        expect(result.current).toBe(false);
        act(() => form.setValue('name', 'Bob'));
        expect(result.current).toBe(true);
    });
});
