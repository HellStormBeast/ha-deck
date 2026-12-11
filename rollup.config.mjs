import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
export default {
	input: "src/plugin.js",
	output: { file: "com.hellstormbeast.hadeck.sdPlugin/bin/plugin.js", format: "es" },
	plugins: [
		nodeResolve({ browser: false, exportConditions: ["node"], preferBuiltins: true }),
		commonjs(),
		terser(),
		{ name: "pkg", generateBundle() { this.emitFile({ fileName: "package.json", source: `{ "type": "module" }`, type: "asset" }); } },
	],
};
