import { assertEquals } from "jsr:@std/assert@1.0.8";
import { matchesSearch, toAdminUserRow } from "../admin-users/search.ts";

const profiles = new Map([
  [
    "11111111-1111-4111-8111-111111111111",
    {
      id: "11111111-1111-4111-8111-111111111111",
      username: "alice_ops",
      display_name: "Alice Odhiambo",
      created_at: "2026-01-01T00:00:00.000Z",
      last_seen_at: null,
      deleted_at: null,
    },
  ],
]);

Deno.test("search matches on email, username and display name", () => {
  const user = { id: "11111111-1111-4111-8111-111111111111", email: "alice@cyberx.test", created_at: "2026-01-01T00:00:00.000Z" };

  assertEquals(matchesSearch(user, "alice@", profiles), true);
  assertEquals(matchesSearch(user, "alice_ops", profiles), true);
  assertEquals(matchesSearch(user, "odhiambo", profiles), true);
  assertEquals(matchesSearch(user, "bob", profiles), false);
});

Deno.test("a user without a profile row is still searchable by email", () => {
  const user = { id: "22222222-2222-4222-8222-222222222222", email: "ghost@cyberx.test", created_at: "2026-01-01T00:00:00.000Z" };

  assertEquals(matchesSearch(user, "ghost", profiles), true);
  assertEquals(matchesSearch(user, "alice", profiles), false);
});

Deno.test("rows fall back to auth data when the profile is missing", () => {
  const user = { id: "22222222-2222-4222-8222-222222222222", email: "ghost@cyberx.test", created_at: "2026-02-02T00:00:00.000Z" };
  const row = toAdminUserRow(user, profiles, new Map());

  assertEquals(row.username, "");
  assertEquals(row.email, "ghost@cyberx.test");
  assertEquals(row.created_at, "2026-02-02T00:00:00.000Z");
  assertEquals(row.roles, []);
  assertEquals(row.deactivated_at, null);
});
