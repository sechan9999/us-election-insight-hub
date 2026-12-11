// Registers the offline test loader. Used as:
//   node --import ./tests/agent/support/register.mjs --test tests/agent/*.test.ts
import { register } from "node:module";
register("./loader.mjs", import.meta.url);
