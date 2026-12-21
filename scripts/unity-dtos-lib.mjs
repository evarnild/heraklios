// The C# DTO generator (§85, B8): the TypeScript compiler API over the types the
// facade exposes, to a C# source text and a protocol hash. Pure apart from
// reading the program; `unity-dtos.mjs` is the CLI that writes the file.
//
// The mapping (B8):
//   union of objects with a string-literal `kind`  base class + one subclass per kind + a converter
//   literal-number union                           int          string literal / union   string
//   number                                         double (or int, see INT_PROPERTIES)
//   T | null, optional T                           nullable T   T[]                      List<T>
//   { [k: string]: V }                             Dictionary<string, V>
// Anything else (tuple, Map, Set, mapped type, mixed union, function, any) throws,
// naming the type. It never falls back to `object`.
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

/** Where the committed C# DTOs live: the one declaration (the CLI, the bundle step and the tests import it). */
export const DTO_FILE = path.join(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  'unity/Heraklios/Assets/Heraklios/Host/Generated/HostDtos.g.cs',
);

/** Roots: where each exposed type is declared (a name the module exports). */
export const DEFAULT_ROOTS = [
  // Named unions first, so a later anonymous copy of one (HostStep's `Question | null`) reuses the name.
  { file: 'src/engine/gameSession.ts', name: 'SessionAction' },
  { file: 'src/engine/gameSession.ts', name: 'Question' },
  { file: 'src/engine/gameSession.ts', name: 'SessionEvent' },
  { file: 'src/engine/actions.ts', name: 'ActionResult' },
  { file: 'src/engine/host.ts', name: 'HostStep' },
  { file: 'src/engine/host.ts', name: 'HostConfig' },
  { file: 'src/engine/state.ts', name: 'GameState' },
  { file: 'src/engine/hostJson.ts', name: 'HostError' },
  { file: 'src/engine/hostJson.ts', name: 'LegalListing' },
  { file: 'src/engine/hostJson.ts', name: 'BoardJson' },
  { file: 'src/engine/hostJson.ts', name: 'StampJson' },
  { file: 'src/engine/hostJson.ts', name: 'ReplyJson' },
  { file: 'src/engine/hostJson.ts', name: 'AttackTargetsJson' },
  { file: 'src/engine/hostJson.ts', name: 'SaveSummaryJson' },
];

/**
 * Numbers that are whole in every game (hex coordinates, ids, counters) are
 * `int` so C# does not cast at every use; every other `number` is `double`.
 * Keyed `Class.property`, where Class is the generated class name.
 */
export const INT_PROPERTIES = new Set([
  'HexCoord.q', 'HexCoord.r', 'Unit.facing', 'GameState.turnNumber', 'GameState.activePlayerIndex',
  'LegalListing.listingId', 'BoardHex.q', 'BoardHex.r',
  'SaveSummaryJson.turnNumber', 'SaveSummaryJson.activePlayerId', 'SaveSummaryJson.playerCount',
  'BoardRiver.aq', 'BoardRiver.ar', 'BoardRiver.bq', 'BoardRiver.br',
]);

/**
 * Properties the DTO leaves out, with the reason. A `Map` goes through
 * `JSON.stringify` as `{}`, so it carries nothing C# could read.
 */
export const OMITTED_PROPERTIES = new Map([
  ['LandAttackDetail.attackerForces', 'a ReadonlyMap serialises as {} (JSON.stringify)'],
]);

const NAMESPACE = 'Heraklios.Host.Dto';
const SKIP_ALIASES = new Set(['__type', '__object']);

const pascal = (name) => name.charAt(0).toUpperCase() + name.slice(1);
const isNullish = (t) => (t.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void)) !== 0;

class Builder {
  constructor(program) {
    this.checker = program.getTypeChecker();
    this.classes = new Map(); // name -> { name, base, props: [{ name, cs, nullable }] }
    this.unions = new Map(); // base name -> { name, kinds: [{ kind, cls }] }
    this.byType = new Map(); // ts.Type -> C# type
    this.bySignature = new Map(); // a union's members as text -> its class name
  }

  fail(type, why) {
    throw new Error(`unity-dtos: unsupported type \`${this.checker.typeToString(type)}\`: ${why}`);
  }

  /** Maps a type to a C# type text; `hint` names an anonymous type after its place. */
  map(type, hint, owner, prop) {
    const t = this.checker;
    if (type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.Never)) this.fail(type, 'any, unknown and never have no C# type');
    if (type.flags & ts.TypeFlags.StringLike) return 'string';
    if (type.flags & ts.TypeFlags.NumberLiteral) return 'int';
    if (type.flags & ts.TypeFlags.Number) return INT_PROPERTIES.has(`${owner}.${prop}`) ? 'int' : 'double';
    if (type.flags & ts.TypeFlags.BooleanLike) return 'bool';
    if (type.isUnion()) return this.mapUnion(type, hint, owner, prop);
    if (type.flags & ts.TypeFlags.Object) {
      if (t.isTupleType(type)) this.fail(type, 'a tuple');
      if (t.isArrayType(type)) return `List<${this.mapElement(t.getTypeArguments(type)[0], hint, owner, prop)}>`;
      return this.mapObject(type, hint);
    }
    return this.fail(type, 'no mapping for this kind of type');
  }

  mapElement(type, hint, owner, prop) {
    return this.map(type, `${hint}Item`, owner, prop);
  }

  mapUnion(type, hint, owner, prop) {
    const members = type.types.filter((m) => !isNullish(m));
    if (members.length === 0) this.fail(type, 'a union of null and undefined');
    if (members.every((m) => m.flags & ts.TypeFlags.BooleanLike)) return 'bool';
    if (members.every((m) => m.flags & ts.TypeFlags.StringLike)) return 'string';
    if (members.every((m) => m.flags & ts.TypeFlags.NumberLiteral)) return 'int';
    if (members.length === 1) return this.map(members[0], hint, owner, prop);
    if (members.every((m) => m.flags & ts.TypeFlags.Object && !this.checker.isArrayType(m))) {
      return this.mapDiscriminated(type, members, type.aliasSymbol?.name ?? hint);
    }
    return this.fail(type, 'a union that is neither literals nor objects with a kind');
  }

  /** The name an object type is generated under. */
  nameOf(type, hint) {
    const sym = type.aliasSymbol ?? type.getSymbol();
    const name = sym?.getName();
    return name && !SKIP_ALIASES.has(name) && !name.startsWith('__') ? name : hint;
  }

  mapObject(type, hint) {
    const sym = type.getSymbol()?.getName();
    if (['Map', 'ReadonlyMap', 'Set', 'ReadonlySet', 'Promise', 'Date', 'Function'].includes(sym)) this.fail(type, `a ${sym}`);
    if (type.getCallSignatures().length > 0) this.fail(type, 'a function');
    if (type.objectFlags & ts.ObjectFlags.Mapped) this.fail(type, 'a mapped type');
    const index = type.getStringIndexType();
    if (index) {
      if (type.getProperties().length > 0) this.fail(type, 'an index signature next to properties');
      return `Dictionary<string, ${this.map(index, `${hint}Value`, hint, '[]')}>`;
    }
    if (this.byType.has(type)) return this.byType.get(type);
    const name = this.nameOf(type, hint);
    this.byType.set(type, name);
    this.addClass(name, type, null);
    return name;
  }

  properties(type, name) {
    const props = [];
    for (const sym of type.getProperties()) {
      const propName = sym.getName();
      if (OMITTED_PROPERTIES.has(`${name}.${propName}`)) continue;
      const decl = sym.valueDeclaration ?? sym.declarations?.[0];
      const propType = this.checker.getTypeOfSymbolAtLocation(sym, decl);
      const optional = (sym.flags & ts.SymbolFlags.Optional) !== 0;
      const nullable = optional || (propType.isUnion() && propType.types.some(isNullish)) || isNullish(propType);
      props.push({ name: propName, cs: this.map(propType, `${name}${pascal(propName)}`, name, propName), nullable });
    }
    return props;
  }

  addClass(name, type, base, skipKind = false) {
    const existing = this.classes.get(name);
    if (existing) {
      if (existing.type !== type && !this.sameShape(existing, type)) this.fail(type, `the class name ${name} is used for two different types`);
      return;
    }
    const entry = { name, base, type, props: [] };
    this.classes.set(name, entry);
    entry.props = this.properties(type, name).filter((p) => !(skipKind && p.name === 'kind'));
  }

  sameShape(existing, type) {
    return JSON.stringify(existing.props) === JSON.stringify(this.properties(type, existing.name));
  }

  mapDiscriminated(type, members, baseName) {
    if (this.unions.has(baseName) && this.unions.get(baseName).type !== type) {
      const known = this.unions.get(baseName).members;
      if (known.length !== members.length) this.fail(type, `the union name ${baseName} is used for two different unions`);
    }
    if (this.unions.has(baseName)) return baseName;
    // The same members under another name (a `Question | null` loses its alias) are one class.
    const signature = members.map((m) => this.checker.typeToString(m)).sort().join('|');
    if (this.bySignature.has(signature)) return this.bySignature.get(signature);
    this.bySignature.set(signature, baseName);
    const kinds = members.map((m) => {
      const kindSym = m.getProperty('kind');
      const kindType = kindSym && this.checker.getTypeOfSymbolAtLocation(kindSym, kindSym.valueDeclaration);
      if (!kindType || !kindType.isStringLiteral()) this.fail(type, 'a union member without a string-literal `kind`');
      return { kind: kindType.value, member: m };
    });
    this.unions.set(baseName, { name: baseName, type, members, kinds: kinds.map((k) => k.kind) });
    this.classes.set(baseName, { name: baseName, base: null, type, props: [], abstractKind: true });
    for (const { kind, member } of kinds) {
      this.addClass(`${baseName}_${kind}`, member, baseName, true);
    }
    return baseName;
  }
}

/** Finds an exported type by name in a module, following re-exports. */
function exportedType(program, root, rootDir) {
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(path.join(rootDir, root.file));
  if (!file) throw new Error(`unity-dtos: ${root.file} is not in the program`);
  const moduleSymbol = checker.getSymbolAtLocation(file);
  let sym = checker.getExportsOfModule(moduleSymbol).find((s) => s.getName() === root.name);
  if (!sym) throw new Error(`unity-dtos: ${root.file} does not export ${root.name}`);
  if (sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
  return checker.getDeclaredTypeOfSymbol(sym);
}

export function createProgramFor(rootDir, files) {
  const configPath = path.join(rootDir, 'tsconfig.json');
  const read = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, rootDir);
  return ts.createProgram(files.map((f) => path.join(rootDir, f)), { ...parsed.options, noEmit: true, types: [] });
}

function csType(cs, nullable) {
  const valueType = ['int', 'double', 'bool'].includes(cs);
  return nullable && valueType ? `${cs}?` : cs;
}

function renderClass(entry) {
  const lines = [];
  const baseText = entry.base ? ` : ${entry.base}` : '';
  if (entry.abstractKind) {
    lines.push(`  [JsonConverter(typeof(${entry.name}Converter))]`);
    lines.push(`  public abstract class ${entry.name}`, '  {', '    [JsonProperty("kind")] public string Kind { get; set; }', '  }');
    return lines;
  }
  lines.push(`  public sealed class ${entry.name}${baseText}`, '  {');
  for (const p of entry.props) {
    lines.push(`    [JsonProperty("${p.name}")] public ${csType(p.cs, p.nullable)} ${pascal(p.name)} { get; set; }`);
  }
  lines.push('  }');
  return lines;
}

function renderConverter(union) {
  const cases = union.kinds.map((k) => `        case "${k}": return typeof(${union.name}_${k});`);
  return [
    `  public sealed class ${union.name}Converter : KindConverter<${union.name}>`,
    '  {',
    '    protected override Type TypeFor(string kind)',
    '    {',
    '      switch (kind)',
    '      {',
    ...cases,
    '        default: return null;',
    '      }',
    '    }',
    '  }',
  ];
}

/** The model the protocol hash covers: every class, its base, and its typed fields. */
function modelOf(builder) {
  const classes = [...builder.classes.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
  return classes.map((c) => ({
    name: c.name,
    base: c.base,
    abstractKind: Boolean(c.abstractKind),
    props: c.props.map((p) => [p.name, csType(p.cs, p.nullable)]),
  }));
}

/**
 * Generates `{ cs, protocolHash, model }`. `rootDir` is the repository root;
 * `roots` defaults to the facade's exposed types.
 */
export function generateDtos({ rootDir, roots = DEFAULT_ROOTS, program } = {}) {
  const prog = program ?? createProgramFor(rootDir, [...new Set(roots.map((r) => r.file))]);
  const builder = new Builder(prog);
  for (const root of roots) {
    const type = exportedType(prog, root, rootDir);
    builder.map(type, root.name, '', root.name);
  }
  const model = modelOf(builder);
  const omitted = [...OMITTED_PROPERTIES.entries()].sort();
  const protocolHash = createHash('sha256').update(JSON.stringify({ model, omitted })).digest('hex');
  return { cs: renderFile(builder, model, protocolHash), protocolHash, model };
}

function renderFile(builder, model, protocolHash) {
  const out = [
    '// <auto-generated>',
    '// Generated by scripts/unity-dtos.mjs (npm run unity:dtos) from the engine types.',
    '// Do not edit: scripts/unity-dtos.test.mjs fails when this file differs from a fresh run.',
    '// </auto-generated>',
    'using System;',
    'using System.Collections.Generic;',
    'using Newtonsoft.Json;',
    '',
    `namespace ${NAMESPACE}`,
    '{',
    '  public static class HostProtocol',
    '  {',
    `    public const string ProtocolHash = "${protocolHash}";`,
    '  }',
    '',
  ];
  for (const m of model) {
    const entry = builder.classes.get(m.name);
    out.push(...renderClass(entry), '');
  }
  for (const union of [...builder.unions.values()].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    out.push(...renderConverter(union), '');
  }
  out.pop();
  out.push('}', '');
  return out.join('\n');
}
