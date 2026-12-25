import ts from "typescript-eslint";
export default ts.config(...ts.configs.recommended, {
  ignores: ["src/database.types.ts", "dist/**"],
});
