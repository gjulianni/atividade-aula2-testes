import type { Database } from "../../../src/database/connection";
import { PgStudentRepository, type Student } from "../../../src/modules/students/students.repository";

function makeRecord(): Student {
  return { ra: 123, name: "Ana" };
}

function normalizeSql(sql: string): string {
  return sql.trim().replace(/\s+/g, " ");
}

describe("PgStudentRepository", () => {
  let query: jest.MockedFunction<Database["query"]>;
  let repository: PgStudentRepository;

  beforeEach(() => {
    query = jest.fn();
    const database: Database = { query };
    repository = new PgStudentRepository(database);
  });

  test("create insere com parâmetros e retorna a linha de RETURNING", async () => {
    const record = makeRecord();
    query.mockResolvedValueOnce({ rows: [record] });

    await expect(repository.create({ ra: 123, name: "Ana" })).resolves.toStrictEqual(record);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "INSERT INTO students (ra, name) VALUES ($1, $2) RETURNING ra, name",
    );
    expect(args).toStrictEqual([[123, "Ana"]]);
  });

  test("findAll consulta as colunas e a ordenação esperadas sem parâmetros", async () => {
    const first = makeRecord();
    const records = [first, { ra: 456, name: "Bruno" }];
    query.mockResolvedValueOnce({ rows: records });

    await expect(repository.findAll()).resolves.toStrictEqual(records);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "SELECT ra, name FROM students ORDER BY name",
    );
    expect(args).toStrictEqual([]);
  });

  test("findAll retorna uma lista vazia quando a consulta não encontra registros", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    await expect(repository.findAll()).resolves.toStrictEqual([]);
  });

  test("findOne aplica o filtro parametrizado e retorna a primeira linha", async () => {
    const first = makeRecord();
    query.mockResolvedValueOnce({ rows: [first, { ra: 456, name: "Bruno" }] });

    await expect(repository.findOne(123)).resolves.toStrictEqual(first);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "SELECT ra, name FROM students WHERE ra = $1",
    );
    expect(args).toStrictEqual([[123]]);
  });

  test("findOne retorna undefined quando a consulta não encontra o registro", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    await expect(repository.findOne(123)).resolves.toBeUndefined();
  });

  test("create propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na inserção");
    query.mockRejectedValueOnce(error);

    await expect(repository.create({ ra: 123, name: "Ana" })).rejects.toBe(error);
  });

  test("findAll propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na listagem");
    query.mockRejectedValueOnce(error);

    await expect(repository.findAll()).rejects.toBe(error);
  });

  test("findOne propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na busca");
    query.mockRejectedValueOnce(error);

    await expect(repository.findOne(123)).rejects.toBe(error);
  });
});
