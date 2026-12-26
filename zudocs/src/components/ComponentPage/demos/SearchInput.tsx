import { useState } from "react";
import { SearchInput } from "@zuccadev-labs/zuix-zui";

export default function SearchInputDemo() {
  const [query, setQuery] = useState("");
  return <SearchInput value={query} onValueChange={setQuery} placeholder="Search projects" />;
}
