/* eslint-disable @typescript-eslint/no-require-imports -- Metro loads a CommonJS config. */
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");
const config = getDefaultConfig(__dirname);
const deps = path.resolve(__dirname, "../../node_modules");
config.watchFolders = [deps];
config.resolver.nodeModulesPaths = [deps];
module.exports = config;
