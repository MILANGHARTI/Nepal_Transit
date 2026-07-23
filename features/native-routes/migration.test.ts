import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  fileURLToPath(
    new URL(
      "../../supabase/migrations/0005_native_routes.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);
const seed = readFileSync(
  fileURLToPath(new URL("../../supabase/seed.sql", import.meta.url)),
  "utf8",
);
const roadRoutingMigration = readFileSync(
  fileURLToPath(
    new URL("../../supabase/migrations/0006_road_routing.sql", import.meta.url),
  ),
  "utf8",
);
const payloadV2Migration = readFileSync(
  fileURLToPath(
    new URL(
      "../../supabase/migrations/0007_native_route_payload_v2.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);
const guidanceMigration = readFileSync(
  fileURLToPath(
    new URL(
      "../../supabase/migrations/0008_map_first_native_route_guidance.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);
const waypointCommentsMigration = readFileSync(
  fileURLToPath(
    new URL(
      "../../supabase/migrations/0009_native_route_waypoint_comments.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);
const indexer = readFileSync(
  fileURLToPath(new URL("../../scripts/sync-devnet-index.ts", import.meta.url)),
  "utf8",
);
const publisher = readFileSync(
  fileURLToPath(
    new URL("../../app/api/native-routes/publish/route.ts", import.meta.url),
  ),
  "utf8",
);

describe("Native Route persistence contract", () => {
  it("defines every required table with RLS and no direct browser writes", () => {
    for (const table of [
      "native_routes",
      "native_route_waypoints",
      "native_route_verifications",
      "native_route_comments",
      "native_route_comment_reactions",
      "native_route_reports",
    ]) {
      expect(migration).toContain(`create table public.${table}`);
      expect(migration).toContain(
        `alter table public.${table} enable row level security`,
      );
    }
    expect(migration).toMatch(
      /revoke insert, update, delete on public\.native_routes[\s\S]+from anon, authenticated/,
    );
  });

  it("enforces immutable hashes, one reaction, no self-like, and cooldown", () => {
    expect(migration).toContain("Native Route trust identity is immutable");
    expect(migration).toContain("unique (canonical_payload_hash, is_demo)");
    expect(migration).toContain("old.is_demo <> new.is_demo");
    expect(migration).toContain(
      "old.chain_proposal_address is distinct from new.chain_proposal_address",
    );
    expect(migration).toContain("unique (comment_id, wallet)");
    expect(migration).toContain(
      "A comment author cannot like their own comment",
    );
    expect(migration).toContain("interval '10 seconds'");
    expect(migration).toContain("create trigger native_route_reports_guard");
    expect(migration).toMatch(
      /native_route_comments_refresh_count[\s\S]+after insert or update of deleted_at or delete/,
    );
    expect(migration).toContain("unique (route_id, verifier_wallet)");
    expect(migration).toContain(
      "for select to anon, authenticated using (not is_hidden)",
    );
    expect(migration).toMatch(
      /grant select \([\s\S]+\) on public\.native_route_comments to anon, authenticated/,
    );
    expect(migration).toContain("waypoint_order = new.waypoint_order");
    expect(roadRoutingMigration).toContain(
      "waypoint_behavior in ('pass-through', 'stop')",
    );
    expect(roadRoutingMigration).toContain("at most 12 points");
    expect(payloadV2Migration).toContain("payload_version in (1, 2)");
    expect(payloadV2Migration).toContain(
      "Version 1 preserves legacy hashes; version 2 commits normalized contributor guidance",
    );
    expect(guidanceMigration).toContain("set point_key = id::text");
    expect(guidanceMigration).toContain("alter column point_key set not null");
    expect(guidanceMigration).toContain("unique (route_id, point_key)");
    expect(guidanceMigration).toContain("guidance_note !~* 'javascript:'");
    expect(seed).toContain("'boudha-origin'");
    expect(seed).toContain("guidance_note");
    expect(publisher).toContain("point_key: point.id");
    expect(publisher).toContain("guidance_note: point.guidanceNote");
    expect(waypointCommentsMigration).toContain(
      "foreign key (route_id, target_point_key)",
    );
    expect(waypointCommentsMigration).toContain(
      "references public.native_route_waypoints (route_id, point_key)",
    );
    expect(waypointCommentsMigration).toContain(
      "grant select (target_point_key)",
    );
    expect(seed).toContain("'baneshwor-waypoint'");
  });

  it("uses fixed demo IDs and conflict-safe chain indexing", () => {
    expect(seed).toContain(
      "delete from public.native_routes where is_demo = true",
    );
    expect(seed).toContain("15200000-0000-4000-8000-000000000001");
    expect(indexer).toContain(
      '.upsert(nativeVerifications, { onConflict: "chain_address" })',
    );
    expect(indexer).toContain('.eq("is_demo", false)');
    expect(indexer).toContain("if (!route.chain_proposal_address) continue");
  });
});
