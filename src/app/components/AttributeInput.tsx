'use client';

import { useEffect, useId, useState } from "react";
import { useDebounce } from "../hooks/useDebounce";
import { searchAttributes } from "../state/attributeStore";

interface Props {
    value: string;
    onChange: (val: string) => void;
}

export default function AttributeInput({ value, onChange }: Props) {
    const [local, setLocal] = useState(value);
    const [options, setOptions] = useState<{ key: string; name: string }[]>([]);
    const debounced = useDebounce(local, 300);
    const listId = useId();

    useEffect(() => {
        setLocal(value);
    }, [value]);

    useEffect(() => {
        let aborted = false;
        async function run() {
            try {
                const { items } = await searchAttributes(debounced, 30);
                if (!aborted) {
                    setOptions(items.map((a) => ({ key: a.key, name: a.name })));
                }
            } catch (e) {
                // errors handled by fetchWithRetry; surface no options on failure
                if (!aborted) setOptions([]);
            }
        }
        void run();
        return () => { aborted = true; };
    }, [debounced]);

    return (
        <div>
            <input
                list={listId}
                value={local}
                onChange={(e) => {
                    setLocal(e.target.value);
                    onChange(e.target.value);
                }}
                placeholder="attribute"
                className="border rounded px-2 py-1 text-white w-64"
            />
            <datalist id={listId}>
                {options.map((a) => (
                    <option key={a.key} value={a.key} label={a.name} />
                ))}
            </datalist>
        </div>
    );
}
