import type { PoolConnection } from "mysql2/promise";

import { mockDatabase } from "@/test-utils/mocks/mockDatabase";
import { armyExperienceQuery } from "@/utils/database/queries/armyExperienceQuery";
import { imageSourceBookAuthorsQuery } from "@/utils/database/queries/imageSourceBookAuthorsQuery";
import { londonGazetteQuery } from "@/utils/database/queries/londonGazetteQuery";
import { medalsQuery } from "@/utils/database/queries/medalsQuery";
import { nzArchivesQuery } from "@/utils/database/queries/nzArchivesQuery";
import { tunnellerEventsQuery } from "@/utils/database/queries/tunnellerEventsQuery";

type TunnellerIdQuery = (
  id: string,
  connection: PoolConnection,
) => Promise<unknown>;

const tunnellerIdQueries: ReadonlyArray<[string, string, TunnellerIdQuery]> = [
  [
    "army experience",
    "army_experience_join.army_experience_t_id",
    (id, connection) => armyExperienceQuery(id, "en", connection),
  ],
  ["book authors", "tunneller.id", imageSourceBookAuthorsQuery],
  [
    "London Gazette",
    "london_gazette_join.london_gazette_t_id",
    londonGazetteQuery,
  ],
  [
    "medals",
    "medal_join.medal_t_id",
    (id, connection) => medalsQuery(id, "en", connection),
  ],
  ["New Zealand archives", "tunneller.id", nzArchivesQuery],
  [
    "tunneller events",
    "event_join.event_t_id",
    (id, connection) => tunnellerEventsQuery(id, "en", connection),
  ],
];

describe("tunneller ID query parameters", () => {
  test.each(tunnellerIdQueries)(
    "%s query binds the tunneller ID",
    async (_name, whereColumn, query) => {
      const { db, exec } = mockDatabase();
      const id = "1 OR 1=1";

      await query(id, db);

      const [sql, values] = exec.mock.calls[0];
      expect(sql).toContain(`WHERE ${whereColumn} = ?`);
      expect(sql.match(/\?/g)).toHaveLength(1);
      expect(sql).not.toContain(id);
      expect(values).toEqual([id]);
    },
  );
});
