import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DTO_FILE, generateDtos } from './unity-dtos-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lf = (text) => text.replace(/\r\n/g, '\n');

describe('the committed HostDtos.g.cs', () => {
  it('equals a fresh in-memory generation (a host-type change must be regenerated)', () => {
    const { cs } = generateDtos({ rootDir: root });
    expect(lf(fs.readFileSync(DTO_FILE, 'utf8'))).toBe(lf(cs));
  });
});

describe('the mapping, on a fixture program', () => {
  let dir;
  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'heraklios-dtos-'));
    fs.writeFileSync(
      path.join(dir, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { strict: true, target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler' } }),
    );
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  // Named roots come first, as in DEFAULT_ROOTS, so an anonymous copy of a union reuses its name.
  const gen = (source, names = ['Root']) => {
    fs.writeFileSync(path.join(dir, 'fixture.ts'), source);
    return generateDtos({ rootDir: dir, roots: names.map((name) => ({ file: 'fixture.ts', name })) });
  };

  const SUPPORTED = `
    export type Dir = 1 | -1;
    export type Edge = 'N' | 'S';
    export interface Pt { q: number; r: number }
    export type Shape =
      | { kind: 'circle'; at: Pt; radius: number }
      | { kind: 'poly'; points: Pt[]; grid: number[][] }
      | { kind: 'none' };
    export interface Root {
      dir: Dir;
      edge: Edge;
      note?: string;
      count: number | null;
      flag: boolean;
      shape: Shape | null;
      shapes: Shape[];
      counts: { [id: string]: number };
    }`;

  it('maps unions, literals, optionals, nullables, arrays and index signatures', () => {
    const { cs } = gen(SUPPORTED, ['Shape', 'Root']);
    expect(cs).toContain('public int Dir { get; set; }');
    expect(cs).toContain('public string Edge { get; set; }');
    expect(cs).toContain('public string Note { get; set; }');
    expect(cs).toContain('public double? Count { get; set; }');
    expect(cs).toContain('public bool Flag { get; set; }');
    expect(cs).toContain('public Shape Shape { get; set; }');
    expect(cs).toContain('public List<Shape> Shapes { get; set; }');
    expect(cs).toContain('public Dictionary<string, double> Counts { get; set; }');
    expect(cs).toContain('public abstract class Shape');
    expect(cs).toContain('public sealed class Shape_circle : Shape');
    expect(cs).toContain('public sealed class Shape_none : Shape');
    expect(cs).toContain('public List<List<double>> Grid { get; set; }');
    expect(cs).toContain('case "poly": return typeof(Shape_poly);');
    expect(cs).toContain('[JsonConverter(typeof(ShapeConverter))]');
  });

  it.each([
    ['a tuple', 'export interface Root { p: [number, number] }'],
    ['a Map', 'export interface Root { m: Map<string, number> }'],
    ['a ReadonlySet', 'export interface Root { m: ReadonlySet<string> }'],
    ['a mapped type', "export interface Root { m: Record<'a' | 'b', number> }"],
    ['any', 'export interface Root { m: any }'],
    ['a function', 'export interface Root { m: () => void }'],
    ['a union with no kind', 'export interface Root { m: { a: 1 } | { b: 2 } }'],
    ['a mixed union', 'export interface Root { m: string | number }'],
  ])('throws, naming the type, for %s', (_what, source) => {
    expect(() => gen(source)).toThrow(/unity-dtos: unsupported type/);
  });

  it('refuses an index signature beside properties', () => {
    expect(() => gen('export interface Root { m: { a: number; [k: string]: number } }')).toThrow(/index signature next to properties/);
  });

  it('refuses one class name for two different types, and accepts two of the same shape', () => {
    const two = (b) => `
      export namespace A { export interface Pt { q: number } }
      export namespace B { export interface Pt { ${b} } }
      export interface Root { a: A.Pt; b: B.Pt }`;
    expect(() => gen(two('r: number'))).toThrow(/class name Pt is used for two different types/);
    expect(() => gen(two('q: number'))).not.toThrow();
  });

  it('refuses one union name for two different unions', () => {
    const source = `
      export namespace A { export type U = { kind: 'x' } | { kind: 'y' } }
      export namespace B { export type U = { kind: 'x' } | { kind: 'y' } | { kind: 'z' } }
      export interface Root { a: A.U; b: B.U }`;
    expect(() => gen(source)).toThrow(/union name U is used for two different unions/);
  });

  it('names the offending type in the message', () => {
    expect(() => gen('export interface Root { m: Map<string, number> }')).toThrow(/Map<string, number>/);
  });

  it('has a protocol hash that is stable for one model and changes with any field type', () => {
    const a = gen(SUPPORTED);
    expect(gen(SUPPORTED).protocolHash).toBe(a.protocolHash);
    const changed = gen(SUPPORTED.replace('radius: number', 'radius: string'));
    expect(changed.protocolHash).not.toBe(a.protocolHash);
    expect(changed.cs).not.toBe(a.cs);
    expect(gen(SUPPORTED.replace("'N' | 'S'", "'N' | 'S' | 'E'")).protocolHash).toBe(a.protocolHash);
  });
});
