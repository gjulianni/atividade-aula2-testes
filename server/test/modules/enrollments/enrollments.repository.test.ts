import type { Database } from "../../../src/database/connection";
import { PgEnrollmentRepository, type Enrollment } from "../../../src/modules/enrollments/enrollments.repository";

const enrollmentColumns = 'student_ra AS "studentRa", course_id AS "courseId", enrolled_at AS "enrolledAt"';

function makeRecord(): Enrollment {
  return {
    studentRa: 123,
    courseId: 7,
    enrolledAt: new Date("2026-01-01T12:00:00Z"),
  };
}

function normalizeSql(sql: string): string {
  return sql.trim().replace(/\s+/g, " ");
}

describe("PgEnrollmentRepository", () => {
  let query: jest.MockedFunction<Database["query"]>;
  let repository: PgEnrollmentRepository;

  beforeEach(() => {
    query = jest.fn();
    const database: Database = { query };
    repository = new PgEnrollmentRepository(database);
  });

  test("create insere com parâmetros e retorna a linha de RETURNING", async () => {
    const record = makeRecord();
    query.mockResolvedValueOnce({ rows: [record] });

    await expect(repository.create(123, 7)).resolves.toStrictEqual(record);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      `INSERT INTO enrollments (student_ra, course_id) VALUES ($1, $2) RETURNING ${enrollmentColumns}`,
    );
    expect(args).toStrictEqual([[123, 7]]);
  });

  test("findAll consulta as colunas e a ordenação esperadas sem parâmetros", async () => {
    const first = makeRecord();
    const records = [first, { ...first, courseId: 8 }];
    query.mockResolvedValueOnce({ rows: records });

    await expect(repository.findAll()).resolves.toStrictEqual(records);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      `SELECT ${enrollmentColumns} FROM enrollments ORDER BY student_ra, course_id`,
    );
    expect(args).toStrictEqual([]);
  });

  test("findAll retorna uma lista vazia quando a consulta não encontra registros", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    await expect(repository.findAll()).resolves.toStrictEqual([]);
  });

  test("findOne aplica o filtro parametrizado e retorna a primeira linha", async () => {
    const first = makeRecord();
    query.mockResolvedValueOnce({ rows: [first, { ...first, courseId: 8 }] });

    await expect(repository.findOne(123, 7)).resolves.toStrictEqual(first);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      `SELECT ${enrollmentColumns} FROM enrollments WHERE student_ra = $1 AND course_id = $2`,
    );
    expect(args).toStrictEqual([[123, 7]]);
  });

  test("findOne retorna undefined quando a consulta não encontra o registro", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    await expect(repository.findOne(123, 7)).resolves.toBeUndefined();
  });

  test("create propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na inserção");
    query.mockRejectedValueOnce(error);

    await expect(repository.create(123, 7)).rejects.toBe(error);
  });

  test("findAll propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na listagem");
    query.mockRejectedValueOnce(error);

    await expect(repository.findAll()).rejects.toBe(error);
  });

  test("findOne propaga a mesma instância de erro do banco", async () => {
    const error = new Error("Falha na busca");
    query.mockRejectedValueOnce(error);

    await expect(repository.findOne(123, 7)).rejects.toBe(error);
  });
});
