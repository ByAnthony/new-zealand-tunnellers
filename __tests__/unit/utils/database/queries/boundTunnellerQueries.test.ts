import { mockDatabase } from "@/test-utils/mocks/mockDatabase";
import { armyExperienceQuery } from "@/utils/database/queries/armyExperienceQuery";
import { medalsQuery } from "@/utils/database/queries/medalsQuery";

describe("tunneller ID query parameters", () => {
  test.each([
    ["army experience", armyExperienceQuery],
    ["medals", medalsQuery],
  ])("%s query binds the tunneller ID", async (_name, query) => {
    const { db, exec } = mockDatabase();
    const id = "1 OR 1=1";

    await query(id, "en", db);

    const [sql, values] = exec.mock.calls[0];
    expect(sql).toMatch(
      /WHERE\s+(?:army_experience_join\.army_experience_t_id|medal_join\.medal_t_id)\s*=\s*\?/,
    );
    expect(sql).not.toContain(id);
    expect(values).toEqual([id]);
  });
});
