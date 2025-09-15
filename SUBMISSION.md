# Technical Decisions and Development Notes

## Framework and Library Decisions

### Core Stack

- **Next.js 15 App Router**
- **React 19**
- **TypeScript**
- **Tailwind CSS**
- **Radix UI + shadcn/ui**: Radix provides unstyled, accessible primitives & shadcn adds pre-styled components with Tailwind

### Testing Framework

- **Playwright**: Selected over Cypress for E2E testing
  - Better cross-browser testing capabilities
  - More reliable element selection and waiting mechanisms
  - Built-in parallelization and retries

### State Management

- **React Context + useReducer Pattern**: Implemented two provider-based state management solutions:
  - **AttributeStateProvider**: Manages attribute metadata with caching, search functionality, and API integration
  - **FilterStateProvider**: Centralized filter state management with URL persistence
- **React Query**: Used for server state management with automatic caching, background refetching, and error handling
- **Reasoning**:
  - Application client state is relatively simple (doesn't justify Redux/Zustand)
  - Context provides centralized logic and eliminates prop drilling

### Performance Optimizations

- **Virtual Table Implementation**: Implemented `useVirtualScrolling` hook for efficient rendering, with pagination for better UX reliability
- **Debounced Search**: Custom `useDebounce` hook to prevent excessive API calls during user input
- **Query Key Management**: Strategic cache invalidation and query key patterns for data freshness

## Major Roadblocks and Solutions

### 1. Virtual Table Scrolling Issues

**Problem**: First implementation was complex and inconsistent, having to manage multiple scroll states.

**Root Cause**: Percentage-based scroll calculations were causing inconsistent behavior with dynamic row heights.

**Solution**: Simplified virtual scrolling implementation with a single scrolling container and `useVirtualScrolling` hook.

### 2. Attribute Search Performance Bottleneck

**Problem**: Initial implementation loaded all attributes upfront, causing:

- Blocking UI rendering while parsing attribute data
- Excessive memory usage for unused attributes

**Solution**: Lazy-loaded, API-backed attribute search:

- **On-demand fetching**: Only load attributes when needed via search queries
- **Intelligent caching**: AttributeStateProvider with request deduplication
- **Debounced search**: Prevent excessive API calls during user typing
- **Result**: Page load time reduced from 3s to 300ms

### 3. State Management Complexity Evolution

**Problem**: Initial monolithic page component became too big with complex filter state.

**Root Cause**: All state logic was concentrated in a single component, making it difficult to:

- Track which filters triggered re-renders
- Debug URL state synchronization issues
- Manage attribute caching efficiently

**Solution**: Modular state architecture:

- **FilterStateProvider**: Centralized filter rules, pagination, and UI state with URL persistence
- **AttributeStateProvider**: Dedicated attribute metadata caching with search functionality and request deduplication
- **React Query**: Server state management with automatic caching and background refetching
- Clear separation of concerns enabling easier debugging and testing

## Technical Assumptions and Trade-offs

### Performance vs. Complexity

- **Decision**: Implement virtual scrolling and limit to 30 visible columns for improved UX
- **Rationale**: Performance issues/lag started to appear with 100+ rows and 20 columns
- **Trade-off**: More complex implementation requires more maintenance

### Shareable Filters

- **Decision**: Save filters to URL for easy sharing and re-use
- **Rationale**: Simple implementation with minimal UI complexity
- **Trade-off**: Very long links, with potential for URL bar overflow (Future improvement can be to create a custom URL shortener)

### State Management Architecture

- **Decision**: Hybrid approach (Context + TanStack Query) over full Redux solution
- **Rationale**: Application complexity doesn't justify heavy state management overhead
- **Trade-off**: Custom implementation requires more setup but provides good performance and bundle size

## Future Enhancements

1. **Enhanced Column Management**: Drag-and-drop reordering/resizing
2. **Advanced Filter UI**: Date pickers, number ranges, etc.
3. **Export Functionality**: CSV export of filtered results

## Fixes

Small linting and formatting fixes to the query engine util functions. (Including type equality checks and explicit undefined checks)
