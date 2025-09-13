'use client';

import React, {useCallback, useEffect, useMemo, useState} from "react";
import {useDebounce} from "../hooks/useDebounce";
import {useAttributeSearch} from "../providers/AttributeStateProvider";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Badge} from "@/components/ui/badge";
import {ChevronLeft, ChevronRight, Search} from "lucide-react";

interface Props {
    columns: string[];
    onToggleColumn: (key: string) => void;
}

const ColumnSelector = React.memo<Props>(({columns, onToggleColumn}) => {
    const [search, setSearch] = useState("");
    const debounced = useDebounce(search, 300);
    const [items, setItems] = useState<{ key: string; name: string }[]>([]);
    const [total, setTotal] = useState<number>(0);
    const [offset, setOffset] = useState(0);
    const limit = 30;
    const searchAttributes = useAttributeSearch();

    useEffect(() => {
        // reset paging when search changes
        setOffset(0);
    }, [debounced]);

    useEffect(() => {
        let aborted = false;

        async function run() {
            try {
                const {items: found, total} = await searchAttributes(debounced, limit, offset);
                if (!aborted) {
                    setItems(found.map((a) => ({key: a.key, name: a.name})));
                    setTotal(total);
                }
            } catch {
                if (!aborted) {
                    setItems([]);
                    setTotal(0);
                }
            }
        }

        void run();
        return () => {
            aborted = true;
        };
    }, [debounced, offset, searchAttributes]);

    const pageInfo = useMemo(() => {
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const currentPage = Math.min(totalPages, Math.floor(offset / limit) + 1);
        return {currentPage, totalPages};
    }, [offset, total]);

    const handlePrevPage = useCallback(() => {
        setOffset((o) => Math.max(0, o - limit));
    }, []);

    const handleNextPage = useCallback(() => {
        setOffset((o) => (o + limit >= total ? o : o + limit));
    }, [total]);

    return (
        <div className="space-y-4">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                <Input
                    aria-label="Search attributes"
                    placeholder="Search attributes..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {items.length} results {total ? `of ~${total}` : ""}
                </span>
                <span>
                  Page {pageInfo.currentPage} of {pageInfo.totalPages}
                </span>
            </div>

            <div className="space-y-2 max-h-40 overflow-y-auto">
                {items.length === 0 ? (
                    <div className="text-sm text-muted-foreground text-center py-4">
                        No attributes found. Try adjusting your search.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-2">
                        {items.map((a) => {
                            const isSelected = columns.includes(a.key);
                            const wouldExceedLimit = !isSelected && columns.length >= 30;

                            return (
                                <Button
                                    key={a.key}
                                    onClick={() => onToggleColumn(a.key)}
                                    variant={isSelected ? "default" : "outline"}
                                    size="sm"
                                    className="justify-start h-9 font-normal"
                                    disabled={wouldExceedLimit}
                                    title={`${a.key} - ${wouldExceedLimit ? 'Maximum 30 columns reached' : `Click to ${isSelected ? 'remove' : 'add'}`}`}
                                >
                                    <div className="flex items-center justify-between w-full">
                                        <span className="truncate">{a.name}</span>
                                        {isSelected && (
                                            <Badge variant="secondary" className="ml-2 text-xs">
                                                Active
                                            </Badge>
                                        )}
                                    </div>
                                </Button>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between">
                <Button
                    onClick={handlePrevPage}
                    disabled={offset === 0}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1"
                >
                    <ChevronLeft className="h-3 w-3"/>
                    Previous
                </Button>
                <Button
                    onClick={handleNextPage}
                    disabled={offset + limit >= total}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1"
                >
                    Next
                    <ChevronRight className="h-3 w-3"/>
                </Button>
            </div>

            <div className="text-xs text-muted-foreground">
                <p>Base columns (SKU, Created, Updated) are always shown.</p>
                <p className="mt-1">Selected: {columns.length}/30 custom attributes</p>
            </div>
        </div>
    );
});

ColumnSelector.displayName = "ColumnSelector";

export default ColumnSelector;
