import { PublicKey } from "@solana/web3.js";

const U64_MAX = (1n << 64n) - 1n;
const I64_MIN = -(1n << 63n);
const I64_MAX = (1n << 63n) - 1n;

export function assertU64(value: bigint, label: string): void {
  if (value < 0n || value > U64_MAX) {
    throw new RangeError(`${label} must fit in an unsigned 64-bit integer.`);
  }
}

export function assertI64(value: bigint, label: string): void {
  if (value < I64_MIN || value > I64_MAX) {
    throw new RangeError(`${label} must fit in a signed 64-bit integer.`);
  }
}

export function assertFixedBytes(
  value: Uint8Array,
  length: number,
  label: string,
): void {
  if (value.length !== length) {
    throw new RangeError(`${label} must contain exactly ${length} bytes.`);
  }
}

export function assertNonzeroHash(value: Uint8Array, label: string): void {
  assertFixedBytes(value, 32, label);
  if (!value.some((byte) => byte !== 0)) {
    throw new RangeError(`${label} cannot be all zeroes.`);
  }
}

export class BinaryWriter {
  readonly #bytes: number[] = [];

  writeU8(value: number): this {
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new RangeError("Value must fit in an unsigned byte.");
    }
    this.#bytes.push(value);
    return this;
  }

  writeBool(value: boolean): this {
    return this.writeU8(value ? 1 : 0);
  }

  writeU16(value: number): this {
    if (!Number.isInteger(value) || value < 0 || value > 65_535) {
      throw new RangeError("Value must fit in an unsigned 16-bit integer.");
    }
    this.#bytes.push(value & 0xff, (value >> 8) & 0xff);
    return this;
  }

  writeU64(value: bigint): this {
    assertU64(value, "Value");
    for (let index = 0n; index < 8n; index += 1n) {
      this.#bytes.push(Number((value >> (index * 8n)) & 0xffn));
    }
    return this;
  }

  writeI64(value: bigint): this {
    assertI64(value, "Value");
    const encoded = value < 0n ? (1n << 64n) + value : value;
    return this.writeU64(encoded);
  }

  writeFixed(value: Uint8Array, length: number, label = "Value"): this {
    assertFixedBytes(value, length, label);
    this.#bytes.push(...value);
    return this;
  }

  toBytes(): Uint8Array {
    return Uint8Array.from(this.#bytes);
  }
}

export class BinaryReader {
  #offset = 0;

  constructor(private readonly bytes: Uint8Array) {}

  get remaining(): number {
    return this.bytes.length - this.#offset;
  }

  readU8(): number {
    return this.readFixed(1)[0] as number;
  }

  readBool(): boolean {
    const value = this.readU8();
    if (value !== 0 && value !== 1) throw new Error("Invalid Borsh boolean.");
    return value === 1;
  }

  readU16(): number {
    const value = this.readFixed(2);
    return (value[0] as number) | ((value[1] as number) << 8);
  }

  readU32(): number {
    const value = this.readFixed(4);
    return new DataView(value.buffer, value.byteOffset, 4).getUint32(0, true);
  }

  readU64(): bigint {
    const value = this.readFixed(8);
    return new DataView(value.buffer, value.byteOffset, 8).getBigUint64(
      0,
      true,
    );
  }

  readI64(): bigint {
    const value = this.readFixed(8);
    return new DataView(value.buffer, value.byteOffset, 8).getBigInt64(0, true);
  }

  readPublicKey(): PublicKey {
    return new PublicKey(this.readFixed(32));
  }

  readFixed(length: number): Uint8Array {
    const end = this.#offset + length;
    if (end > this.bytes.length)
      throw new Error("Account data ended unexpectedly.");
    const value = this.bytes.slice(this.#offset, end);
    this.#offset = end;
    return value;
  }
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}
