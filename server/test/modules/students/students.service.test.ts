import type { Student, StudentRepository } from "../../../src/modules/students/students.repository";
import { StudentsService } from "../../../src/modules/students/students.service";

function makeRecord(): Student {
  return { ra: 123, name: "Ana" };
}

describe("StudentsService", () => {
  let repository: jest.Mocked<StudentRepository>;
  let service: StudentsService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new StudentsService(repository);
  });

  test("create retorna o registro criado e chama o repositório uma vez com os dados", async () => {
    const input = { ra: 123, name: "Ana" };
    const record = makeRecord();
    repository.create.mockResolvedValueOnce(record);

    await expect(service.create(input)).resolves.toEqual(record);
    expect(repository.create.mock.calls).toStrictEqual([[input]]);
  });

  test("create rejeita RA zero com status 400 sem chamar o repositório", async () => {
    await expect(service.create({ ra: 0, name: "Ana" })).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  test("create traduz duplicidade para status 409", async () => {
    repository.create.mockRejectedValueOnce({ code: "23505" });

    await expect(service.create({ ra: 123, name: "Ana" })).rejects.toMatchObject({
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

    await expect(service.findOne(123)).resolves.toEqual(record);
    expect(repository.findOne.mock.calls).toStrictEqual([[123]]);
  });

  test("findOne retorna erro com status 404 para registro inexistente", async () => {
    repository.findOne.mockResolvedValueOnce(undefined);

    await expect(service.findOne(123)).rejects.toMatchObject({ statusCode: 404 });
  });

  test("create propaga a mesma instância de erro inesperado", async () => {
    const error = new Error("Falha na criação");
    repository.create.mockRejectedValueOnce(error);

    await expect(service.create({ ra: 123, name: "Ana" })).rejects.toBe(error);
  });
});
