export type MaybePromise<T> = T | Promise<T>;

export type SubmitResult =
    | { success: true }
    | { success: false; reason: 'validation' | 'submit_error'; error?: unknown };

export type Path<T> = T extends object
    ? {
          [K in keyof T & string]: T[K] extends unknown[]
              ? T[K][number] extends object
                  ? K | `${K}.${number}` | `${K}.${number}.${Path<T[K][number]>}`
                  : K | `${K}.${number}`
              : T[K] extends object
              ? K | `${K}.${Path<T[K]>}`
              : K;
      }[keyof T & string]
    : never;

export type PathValue<T, P extends string> = P extends `${infer K}.${infer Rest}`
    ? K extends keyof T
        ? PathValue<T[K], Rest>
        : [T] extends [unknown[]]
        ? PathValue<T[number], Rest>
        : never
    : P extends keyof T
      ? T[P]
      : [T] extends [unknown[]]
      ? T[number]
      : never;

export type FormErrors<T> = {
    [K in keyof T]?: T[K] extends unknown[]
        ? T[K][number] extends object
            ? Array<FormErrors<T[K][number]> | undefined>
            : string
        : T[K] extends object
        ? FormErrors<T[K]>
        : string;
};

export type TouchedState<T> = {
    [K in keyof T]?: T[K] extends object ? TouchedState<T[K]> : boolean;
};

export type DeepPartial<T> = {
    [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export interface FormMeta {
    isDirty: boolean;
    isSubmitting: boolean;
    isValidating: boolean;
    submitCount: number;
}

export interface FormState<T> {
    values: T;
    errors: FormErrors<T>;
    touched: TouchedState<T>;
    meta: FormMeta;
}

export type Listener = () => void;

export type ValidateOn = 'change' | 'blur' | 'submit';

export interface FormStore<T extends object> {
    getValues(): T;
    getValue<P extends Path<T>>(path: P): PathValue<T, P>;
    getErrors(): FormErrors<T>;
    getError<P extends Path<T>>(path: P): string | undefined;
    getMeta(): FormMeta;
    getSnapshot(): FormState<T>;
    isChanged(): boolean;

    setValue<P extends Path<T>>(path: P, value: PathValue<T, P>): void;
    setValues(partial: DeepPartial<T>): void;
    reset(options?: CreateFormStoreOptions<T>): void;

    getTouched(): TouchedState<T>;
    isTouched<P extends Path<T>>(path: P): boolean;
    touch<P extends Path<T>>(path: P): void;
    untouch<P extends Path<T>>(path: P): void;

    setError<P extends Path<T>>(path: P, error: string): void;
    clearError<P extends Path<T>>(path: P): void;
    clearErrors(): void;

    getInitialValues(): T;
    isDirtyField<P extends Path<T>>(path: P): boolean;

    validate(): Promise<boolean>;
    submit(): Promise<SubmitResult>;

    subscribe(listener: Listener): () => void;
    subscribeToField<P extends Path<T>>(path: P, listener: Listener): () => void;
}

export interface CreateFormStoreOptions<T extends object> {
    initialValues: T;
    validate?: (values: T) => MaybePromise<FormErrors<T>>;
    onSubmit: (values: T) => MaybePromise<void>;
    validateOn?: ValidateOn | ValidateOn[];
}
