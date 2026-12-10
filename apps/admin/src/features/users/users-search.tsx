"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function UsersSearch({ initialSearch }: { initialSearch: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialSearch);

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        const trimmed = value.trim();
        if (trimmed) params.set("search", trimmed);
        router.push(`/users${params.toString() ? `?${params}` : ""}`);
      }}
    >
      <div className="flex-1">
        <Input
          label="Search accounts"
          name="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Email, username or display name"
          maxLength={80}
          autoComplete="off"
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {initialSearch ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setValue("");
              router.push("/users");
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>
    </form>
  );
}
