import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const root=resolve(import.meta.dirname,"../../../../..");
const app=resolve(root,"apps/playground");
function filesUnder(directory:string):string[]{
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const path=resolve(directory,entry.name);
    return entry.isDirectory()?filesUnder(path):entry.isFile()?[path]:[];
  });
}

test("course content uses native MDX without standalone HTML lessons",()=>{
  const docs=filesUnder(resolve(root,"docs"));
  expect(docs.filter(path=>path.endsWith(".mdx")).length).toBeGreaterThan(0);
  expect(docs.filter(path=>path.endsWith(".html"))).toEqual([]);
  for(const path of docs.filter(path=>path.endsWith(".mdx"))){
    const source=readFileSync(path,"utf8");
    expect(source,path).not.toMatch(/<iframe\b|RecordedSimulator|lessons\/[^\s"'<>]*\.html/i);
  }
  expect(existsSync(resolve(root,"lessons"))).toBe(false);
  expect(existsSync(resolve(app,"public/lessons"))).toBe(false);
});
test("component registry aliases resolve to existing source directories",()=>{
  const config=JSON.parse(readFileSync(resolve(app,"moyaforge.components.json"),"utf8")) as {aliases:Record<string,string>};
  const tsconfig=JSON.parse(readFileSync(resolve(app,"tsconfig.json"),"utf8")) as {compilerOptions:{paths:Record<string,string[]>}};
  for(const alias of Object.values(config.aliases)){
    const paths=tsconfig.compilerOptions.paths[alias+"/*"];
    expect(paths,alias).toBeDefined();
    for(const path of paths) expect(existsSync(resolve(app,path.replace(/\/\*$/,""))),alias).toBe(true);
  }
});

test("course pages follow the numbered-directory convention",()=>{
  const docs=resolve(root,"docs");
  for(const path of filesUnder(docs).filter(path=>/\.mdx?$/.test(path))){
    const segments=path.slice(docs.length+1).split(/[/\\]/);
    expect(segments.pop(),path).toMatch(/^(?:page|\d+-[a-z0-9]+(?:-[a-z0-9]+)*)\.mdx?$/);
    for(const segment of segments) expect(segment,path).toMatch(/^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const frontmatter=readFileSync(path,"utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1]??"";
    expect(frontmatter,path).not.toMatch(/^order\s*:/m);
  }
});
