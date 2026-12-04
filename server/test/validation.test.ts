import { HttpError } from "../src/errors";
import { parseId, positiveInteger, validateBody, validateName } from "../src/validation";

function expectBadRequest(validate: () => unknown) {
  expect(validate).toThrow(HttpError);
  expect(validate).toThrow(expect.objectContaining({ statusCode: 400 }));
}

describe("positiveInteger", () => {
  test.each([1, 2147483647])("aceita o inteiro %p", (value) => {
    expect(positiveInteger(value, "RA")).toBe(value);
  });

  test.each([0, -1, 1.5, NaN, Infinity, 2147483648, "123", null, undefined])(
    "lança HttpError 400 para %p",
    (value) => expectBadRequest(() => positiveInteger(value, "RA")),
  );
});

describe("parseId", () => {
  test.each([
    ["1", 1],
    ["2147483647", 2147483647],
  ])("converte %p para %p", (value, expected) => {
    expect(parseId(value, "RA")).toBe(expected);
  });

  test.each(["1abc", "1.2", "1e2", "", "-1", "0", "2147483648", 123])(
    "lança HttpError 400 para %p",
    (value) => expectBadRequest(() => parseId(value, "RA")),
  );
});

describe("validateName", () => {
  test.each(["Ana", "a".repeat(100)])("preserva o nome %p", (value) => {
    expect(validateName(value)).toBe(value);
  });

  test.each(["", "ab", "   ", " a ", "a".repeat(101), 123, null, undefined])(
    "lança HttpError 400 para %p",
    (value) => expectBadRequest(() => validateName(value)),
  );
});

describe("validateBody", () => {
  test("preserva a referência e o conteúdo de um objeto congelado", () => {
    const body = Object.freeze({ name: "Ana" });

    expect(validateBody(body)).toBe(body);
    expect(body).toStrictEqual({ name: "Ana" });
  });

  test.each([[null], [undefined], [[]], ["Ana"], [12]])(
    "lança HttpError 400 para %p",
    (value) => expectBadRequest(() => validateBody(value)),
  );

  test("preserva a referência e o conteúdo de um objeto com campo extra", () => {
    const body = { name: "Ana", extra: true };

    expect(validateBody(body)).toBe(body);
    expect(body).toStrictEqual({ name: "Ana", extra: true });
  });
});
