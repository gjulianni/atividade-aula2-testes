import type { Course, CourseRepository } from "../../../src/modules/courses/courses.repository";
import { CoursesService } from "../../../src/modules/courses/courses.service";

function makeRecord(): Course {
  return { id: 123, name: "Qualidade" };
}

describe("CoursesService", () => {
  let repository: jest.Mocked<CourseRepository>;
  let service: CoursesService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new CoursesService(repository);
  });

  test("create retorna o registro criado e chama o repositório uma vez com os dados", async () => {
    const input = { name: "Qualidade" };
    const record = makeRecord();
    repository.create.mockResolvedValueOnce(record);

    await expect(service.create(input)).resolves.toEqual(record);
    expect(repository.create.mock.calls).toStrictEqual([[input]]);
  });

  test.each([null, {}, { name: "A" }])(
    "create rejeita os dados inválidos %p com status 400 sem chamar o repositório",
    async (input) => {
      await expect(service.create(input)).rejects.toMatchObject({ statusCode: 400 });
      expect(repository.create).not.toHaveBeenCalled();
    },
  );

  test("create traduz duplicidade para status 409", async () => {
    repository.create.mockRejectedValueOnce({ code: "23505" });

    await expect(service.create({ name: "Qualidade" })).rejects.toMatchObject({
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

    await expect(service.create({ name: "Qualidade" })).rejects.toBe(error);
  });

  test("findOne rejeita identificador zero com status 400 sem consultar o repositório", async () => {
    await expect(service.findOne(0)).rejects.toMatchObject({ statusCode: 400 });
    expect(repository.findOne).not.toHaveBeenCalled();
  });

  test("findAll propaga a mesma instância de erro inesperado", async () => {
    const error = new Error("Falha na listagem");
    repository.findAll.mockRejectedValueOnce(error);

    await expect(service.findAll()).rejects.toBe(error);
  });

  test("findOne propaga a mesma instância de erro inesperado", async () => {
    const error = new Error("Falha na busca");
    repository.findOne.mockRejectedValueOnce(error);

    await expect(service.findOne(123)).rejects.toBe(error);
  });

  test("observa findOne com um spy sobre um stub", async () => {
    const course = { id: 1, name: "Qualidade" };
    const stub: CourseRepository = {
      create: async () => course,
      findAll: async () => [course],
      findOne: async () => course,
    };
    const findOne = jest.spyOn(stub, "findOne");

    await expect(new CoursesService(stub).findOne(1)).resolves.toEqual(course);
    expect(findOne).toHaveBeenCalledWith(1);
  });

  test("create encaminha somente o nome quando há campos extras", async () => {
    repository.create.mockResolvedValueOnce({ id: 123, name: "Qualidade" });

    await service.create({ name: "Qualidade", extra: true });

    expect(repository.create.mock.calls).toStrictEqual([[{ name: "Qualidade" }]]);
  });
});
