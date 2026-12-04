import type { Enrollment, EnrollmentRepository } from "../../../src/modules/enrollments/enrollments.repository";
import { EnrollmentsService } from "../../../src/modules/enrollments/enrollments.service";

function makeRecord(): Enrollment {
  return {
    studentRa: 123,
    courseId: 1,
    enrolledAt: new Date("2026-01-01T12:00:00Z"),
  };
}

describe("EnrollmentsService", () => {
  let repository: jest.Mocked<EnrollmentRepository>;
  let service: EnrollmentsService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new EnrollmentsService(repository);
  });

  test("create retorna o registro criado e chama o repositório uma vez com os dados", async () => {
    const input = { studentRa: 123, courseId: 1 };
    const record = makeRecord();
    repository.create.mockResolvedValueOnce(record);

    await expect(service.create(input)).resolves.toEqual(record);
    expect(repository.create.mock.calls).toStrictEqual([[123, 1]]);
  });

  test.each([
    { studentRa: 0, courseId: 1 },
    { studentRa: 123, courseId: 0 },
  ])("create rejeita a chave inválida %p com status 400 sem chamar o repositório", async (input) => {
    await expect(service.create(input)).rejects.toMatchObject({ statusCode: 400 });
    expect(repository.create).not.toHaveBeenCalled();
  });

  test("create traduz referência inexistente para status 404", async () => {
    repository.create.mockRejectedValueOnce({ code: "23503" });

    await expect(service.create({ studentRa: 123, courseId: 1 })).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  test("create traduz duplicidade para status 409", async () => {
    repository.create.mockRejectedValueOnce({ code: "23505" });

    await expect(service.create({ studentRa: 123, courseId: 1 })).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  test("findAll retorna a lista do stub após uma chamada sem argumentos", async () => {
    const records = [makeRecord()];
    repository.findAll.mockResolvedValueOnce(records);

    await expect(service.findAll()).resolves.toEqual(records);
    expect(repository.findAll.mock.calls).toStrictEqual([[]]);
  });

  test("findOne retorna o registro e encaminha os identificadores em uma chamada", async () => {
    const record = makeRecord();
    repository.findOne.mockResolvedValueOnce(record);

    await expect(service.findOne(123, 1)).resolves.toEqual(record);
    expect(repository.findOne.mock.calls).toStrictEqual([[123, 1]]);
  });

  test("findOne retorna erro com status 404 para registro inexistente", async () => {
    repository.findOne.mockResolvedValueOnce(undefined);

    await expect(service.findOne(123, 1)).rejects.toMatchObject({ statusCode: 404 });
    expect(repository.findOne.mock.calls).toStrictEqual([[123, 1]]);
  });

  test("create propaga a mesma instância de erro inesperado", async () => {
    const error = new Error("Falha na criação");
    repository.create.mockRejectedValueOnce(error);

    await expect(service.create({ studentRa: 123, courseId: 1 })).rejects.toBe(error);
  });
});
