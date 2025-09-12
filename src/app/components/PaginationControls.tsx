'use client';

interface Props {
  offset: number;
  total: number;
  limit: number;
  currentPage: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}

export default function PaginationControls({ offset, total, limit, currentPage, totalPages, onPrev, onNext }: Props) {
  return (
    <section className="flex items-center justify-between mt-3">
      <div>
        <span className="text-sm">Total: {total}</span>
      </div>
      <div className="flex items-center gap-2">
        <button disabled={offset === 0} onClick={onPrev} className="px-3 py-2 border rounded disabled:opacity-50">Prev</button>
        <span className="text-sm">Page {currentPage} / {totalPages}</span>
        <button disabled={offset + limit >= total} onClick={onNext} className="px-3 py-2 border rounded disabled:opacity-50">Next</button>
      </div>
    </section>
  );
}
