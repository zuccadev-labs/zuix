import { useState } from "react";
import { Pagination } from "@zuccadev-labs/zuix-zui";

export default function PaginationDemo() {
  const [page, setPage] = useState(2);
  return <Pagination page={page} pageCount={20} onPageChange={setPage} />;
}
