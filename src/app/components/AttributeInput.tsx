'use client';

import {useCallback, useEffect, useRef, useState} from "react";
import {Check, ChevronsUpDown, Loader2} from "lucide-react";
import {useDebounce} from "../hooks/useDebounce";
import {useAttributeMap, useAttributeSearch} from "../providers/AttributeStateProvider";
import {cn} from "@/lib/utils";
import {Button} from "@/components/ui/button";
import {Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,} from "@/components/ui/command";
import {Popover, PopoverContent, PopoverTrigger,} from "@/components/ui/popover";

interface Props {
    value: string;
    onChange: (val: string) => void;
}

interface AttributeOption {
    key: string;
    name: string;
}

export default function AttributeInput({value, onChange}: Props) {
    const [open, setOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [options, setOptions] = useState<AttributeOption[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [currentPage, setCurrentPage] = useState(0);
    const debouncedSearch = useDebounce(searchQuery, 300);
    const scrollRef = useRef<HTMLDivElement>(null);
    const optionsLengthRef = useRef(0);
    const searchQueryRef = useRef("");
    const ITEMS_PER_PAGE = 30;
    
    // Get hooks first before using them in effects
    const attributeMap = useAttributeMap();
    const searchAttributes = useAttributeSearch();

    // Update refs to track current values without causing re-renders
    optionsLengthRef.current = options.length;
    searchQueryRef.current = searchQuery;

    // Load initial options only when dropdown is opened for the first time
    useEffect(() => {
        if (!open || optionsLengthRef.current > 0 || searchQueryRef.current) return;

        let aborted = false;
        setLoading(true);

        async function loadInitialOptions() {
            try {
                const result = await searchAttributes("", ITEMS_PER_PAGE, 0);
                if (!aborted) {
                    const newOptions = result.items.map((a) => ({key: a.key, name: a.name}));
                    setOptions(newOptions);
                    setHasMore(result.items.length === ITEMS_PER_PAGE && result.total > ITEMS_PER_PAGE);
                    setCurrentPage(1);
                }
            } catch {
                if (!aborted) setOptions([]);
            } finally {
                if (!aborted) setLoading(false);
            }
        }

        loadInitialOptions();
        return () => {
            aborted = true;
        };
    }, [open, searchAttributes]); // Only depend on open

    // Search for options based on debounced search query
    useEffect(() => {
        if (!debouncedSearch) {
            return;
        }

        let aborted = false;
        setLoading(true);
        setOptions([]);
        setCurrentPage(1);

        async function searchOptions() {
            try {
                const result = await searchAttributes(debouncedSearch, ITEMS_PER_PAGE, 0);
                if (!aborted) {
                    const newOptions = result.items.map((a) => ({key: a.key, name: a.name}));
                    setOptions(newOptions);
                    setHasMore(result.items.length === ITEMS_PER_PAGE && result.total > ITEMS_PER_PAGE);
                }
            } catch {
                if (!aborted) setOptions([]);
            } finally {
                if (!aborted) setLoading(false);
            }
        }

        searchOptions();
        return () => {
            aborted = true;
        };
    }, [debouncedSearch, searchAttributes]);

    // Load more options when scrolling
    const loadMore = useCallback(async () => {
        if (loadingMore || !hasMore) return;

        setLoadingMore(true);
        try {
            const query = debouncedSearch || "";
            const offset = currentPage * ITEMS_PER_PAGE;
            const result = await searchAttributes(query, ITEMS_PER_PAGE, offset);

            const newOptions = result.items.map((a) => ({key: a.key, name: a.name}));

            setOptions(prev => [...prev, ...newOptions]);
            setHasMore(result.items.length === ITEMS_PER_PAGE && (offset + ITEMS_PER_PAGE) < result.total);
            setCurrentPage(prev => prev + 1);
        } catch {
            // Handle error silently
        } finally {
            setLoadingMore(false);
        }
    }, [loadingMore, hasMore, debouncedSearch, currentPage, searchAttributes]);

    // Handle scroll events with debouncing to prevent excessive calls
    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const {scrollTop, scrollHeight, clientHeight} = e.currentTarget;

        // Only trigger loadMore when near the bottom and not already loading
        if (scrollHeight - scrollTop <= clientHeight * 1.5 && !loadingMore) {
            loadMore();
        }
    }, [loadMore, loadingMore]);

    // Try to find the selected option in the local options first, then fall back to the global attribute map
    const selectedOption = options.find(option => option.key === value) ||
        (value && attributeMap[value] ? {key: value, name: attributeMap[value].name} : null);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between text-left"
                >
                    <span className="flex-1 truncate text-left">
                        {selectedOption ? (
                            <>
                                {selectedOption.name}
                                <span className="ml-2 text-xs text-muted-foreground">({selectedOption.key})</span>
                            </>
                        ) : (
                            <span className="text-muted-foreground">Select attribute...</span>
                        )}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50"/>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0" align="start">
                <Command>
                    <CommandInput
                        placeholder="Search attributes..."
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                    />
                    <CommandList
                        ref={scrollRef}
                        onScroll={handleScroll}
                        className="max-h-[300px] overflow-y-auto"
                    >
                        <CommandEmpty>
                            {loading ? (
                                <div className="flex items-center justify-center py-4">
                                    <Loader2 className="h-4 w-4 animate-spin mr-2"/>
                                    <span>Searching...</span>
                                </div>
                            ) : (
                                "No attributes found."
                            )}
                        </CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.key}
                                    value={option.key}
                                    onSelect={(currentValue) => {
                                        onChange(currentValue === value ? "" : currentValue);
                                        setOpen(false);
                                    }}
                                    className="flex items-center justify-between"
                                >
                                    <div className="flex flex-col items-start">
                                        <span className="font-medium">{option.name}</span>
                                        <span className="text-xs text-muted-foreground">{option.key}</span>
                                    </div>
                                    <Check
                                        className={cn(
                                            "ml-auto h-4 w-4",
                                            value === option.key ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                </CommandItem>
                            ))}
                            {loadingMore && (
                                <div className="flex items-center justify-center py-2">
                                    <Loader2 className="h-4 w-4 animate-spin mr-2"/>
                                    <span className="text-sm text-muted-foreground">Loading more...</span>
                                </div>
                            )}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}