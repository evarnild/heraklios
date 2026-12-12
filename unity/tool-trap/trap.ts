// A deliberate trap (§85, B19). If any TypeScript tool (tsc, eslint, vite)
// picks up unity/, `npm run verify` or the dev server fails at once here:
// a type error and a lint error. Nothing imports this file.
export const trapNumber: number = 'this is not a number';
debugger;
var trapUnused = 1;
console.log(undefinedGlobalForTheTrap);
