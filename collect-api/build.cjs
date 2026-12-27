const esbuild=require("esbuild");
const fs=require("node:fs");
esbuild.buildSync({entryPoints:["lib/render-feedback.mjs"],bundle:true,platform:"node",target:"node22",format:"esm",outfile:"functions/render-feedback.mjs",banner:{js:'import {createRequire as createLocalRequire} from "node:module";const require=createLocalRequire(import.meta.url);'}});
esbuild.buildSync({entryPoints:["lib/render-asset.mjs"],bundle:true,platform:"node",target:"node22",format:"esm",outfile:"functions/render-asset.mjs"});
