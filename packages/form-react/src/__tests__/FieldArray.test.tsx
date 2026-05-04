// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useForm } from '../useForm.js';
import { FormProvider } from '../FormProvider.js';
import { FieldArray } from '../FieldArray.js';

type Values = { tags: string[] };
const initial: Values = { tags: ['a', 'b'] };

describe('FieldArray', () => {
    it('renders items from explicit form prop', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <FieldArray name="tags" form={form}>
                {({ items }) =>
                    items.map((tag, i) => (
                        <span key={i} data-testid={`tag-${i}`}>
                            {tag}
                        </span>
                    ))
                }
            </FieldArray>,
        );

        expect(screen.getByTestId('tag-0').textContent).toBe('a');
        expect(screen.getByTestId('tag-1').textContent).toBe('b');
    });

    it('renders items from context', () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <FormProvider form={form}>
                <FieldArray<Values, 'tags'> name="tags">
                    {({ items }) => <span data-testid="count">{items.length}</span>}
                </FieldArray>
            </FormProvider>,
        );

        expect(screen.getByTestId('count').textContent).toBe('2');
    });

    it('append adds an item', async () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <FieldArray name="tags" form={form}>
                {({ items, append }) => (
                    <>
                        <span data-testid="count">{items.length}</span>
                        <button onClick={() => append('c')}>add</button>
                    </>
                )}
            </FieldArray>,
        );

        await userEvent.click(screen.getByText('add'));
        expect(screen.getByTestId('count').textContent).toBe('3');
        expect(form.getValue('tags' as never)).toEqual(['a', 'b', 'c']);
    });

    it('remove removes an item by index', async () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <FieldArray name="tags" form={form}>
                {({ items, remove }) => (
                    <>
                        <span data-testid="count">{items.length}</span>
                        <button onClick={() => remove(0)}>remove first</button>
                    </>
                )}
            </FieldArray>,
        );

        await userEvent.click(screen.getByText('remove first'));
        expect(screen.getByTestId('count').textContent).toBe('1');
        expect(form.getValue('tags' as never)).toEqual(['b']);
    });

    it('replace replaces an item by index', async () => {
        const form = renderHook(() =>
            useForm({ initialValues: initial, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <FieldArray name="tags" form={form}>
                {({ items, replace }) => (
                    <>
                        <span data-testid="first">{items[0]}</span>
                        <button onClick={() => replace(0, 'z')}>replace</button>
                    </>
                )}
            </FieldArray>,
        );

        await userEvent.click(screen.getByText('replace'));
        expect(screen.getByTestId('first').textContent).toBe('z');
    });

    it('throws when used without form prop and outside FormProvider', () => {
        expect(() =>
            render(
                <FieldArray<Values, 'tags'> name="tags">
                    {() => null}
                </FieldArray>,
            ),
        ).toThrow('<FieldArray> requires a `form` prop or must be inside <FormProvider>');
    });

    it('renders empty array when value is undefined', () => {
        const form = renderHook(() =>
            useForm({ initialValues: { tags: undefined as unknown as string[] }, onSubmit: vi.fn() }),
        ).result.current;

        render(
            <FieldArray name="tags" form={form}>
                {({ items }) => <span data-testid="count">{items.length}</span>}
            </FieldArray>,
        );

        expect(screen.getByTestId('count').textContent).toBe('0');
    });
});
