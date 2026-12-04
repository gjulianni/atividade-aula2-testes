import type { Database } from "../../../src/database/connection";
import { PgCourseRepository, type Course } from "../../../src/modules/courses/courses.repository";

function makeRecord(): Course {
  return { id: 7, name: "Qualidade" };
}

function normalizeSql(sql: string): string {
  return sql.trim().replace(/\s+/g, " ");
}

describe("PgCourseRepository", () => {
  let query: jest.MockedFunction<Database["query"]>;
  let repository: PgCourseRepository;

  beforeEach(() => {
    query = jest.fn();
    const database: Database = { query };
    repository = new PgCourseRepository(database);
  });

  test("create insere com parâmetros e retorna a linha de RETURNING", async () => {
    const record = makeRecord();
    query.mockResolvedValueOnce({ rows: [record] });

    await expect(repository.create({ name: "Qualidade" })).resolves.toStrictEqual(record);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "INSERT INTO courses (name) VALUES ($1) RETURNING id, name",
    );
    expect(args).toStrictEqual([["Qualidade"]]);
  });

  test("findAll consulta as colunas e a ordenação esperadas sem parâmetros", async () => {
    const first = makeRecord();
    const records = [first, { id: 8, name: "Redes" }];
    query.mockResolvedValueOnce({ rows: records });

    await expect(repository.findAll()).resolves.toStrictEqual(records);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "SELECT id, name FROM courses ORDER BY id",
    );
    expect(args).toStrictEqual([]);
  });

  test("findAll retorna uma lista vazia quando a consulta não encontra registros", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    await expect(repository.findAll()).resolves.toStrictEqual([]);
  });

  test("findOne aplica o filtro parametrizado e retorna a primeira linha", async () => {
    const first = makeRecord();
    query.mockResolvedValueOnce({ rows: [first, { id: 8, name: "Redes" }] });

    await expect(repository.findOne(7)).resolves.toStrictEqual(first);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "SELECT id, name FROM courses WHERE id = $1",
    );
    expect(args).toStrictEqual([[7]]);
  });

  test("findOne retorna undefined quando a consulta não encontra o registro", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    await expect(repository.findOne(7)).resolves.toBeUndefined();
  });

  test("create propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na inserção");
    query.mockRejectedValueOnce(error);

    await expect(repository.create({ name: "Qualidade" })).rejects.toBe(error);
  });

  test("findAll propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na listagem");
    query.mockRejectedValueOnce(error);

    await expect(repository.findAll()).rejects.toBe(error);
  });

  test("findOne propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na busca");
    query.mockRejectedValueOnce(error);

    await expect(repository.findOne(7)).rejects.toBe(error);
  });
});
