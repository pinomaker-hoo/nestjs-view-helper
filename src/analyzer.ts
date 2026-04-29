import {
  Project,
  ClassDeclaration,
  Decorator,
  SyntaxKind,
  ObjectLiteralExpression,
  ArrayLiteralExpression,
} from "ts-morph";
import * as path from "path";
import * as fs from "fs";

export interface MethodInfo {
  name: string;
  httpMethod?: string;
  route?: string;
  filePath: string;
  line: number;
}

export interface ClassInfo {
  name: string;
  kind: "module" | "controller" | "injectable" | "unknown";
  filePath: string;
  line: number;
  methods: MethodInfo[];
  injects: string[];
  imports: string[];
  providers: string[];
  controllers: string[];
  exports: string[];
}

export interface AnalysisResult {
  classes: ClassInfo[];
}

const HTTP_DECORATORS = new Set([
  "Get",
  "Post",
  "Put",
  "Patch",
  "Delete",
  "Options",
  "Head",
  "All",
]);

export function analyzeProject(rootPath: string): AnalysisResult {
  const tsconfigPath = path.join(rootPath, "tsconfig.json");
  const project = fs.existsSync(tsconfigPath)
    ? new Project({ tsConfigFilePath: tsconfigPath, skipAddingFilesFromTsConfig: false })
    : new Project({ compilerOptions: { allowJs: false } });

  if (!fs.existsSync(tsconfigPath)) {
    project.addSourceFilesAtPaths([
      path.join(rootPath, "src/**/*.ts"),
      path.join(rootPath, "apps/**/*.ts"),
      path.join(rootPath, "libs/**/*.ts"),
      path.join(rootPath, "packages/**/*.ts"),
    ]);
  } else {
    project.addSourceFilesAtPaths([
      path.join(rootPath, "src/**/*.ts"),
      path.join(rootPath, "apps/**/*.ts"),
      path.join(rootPath, "libs/**/*.ts"),
      path.join(rootPath, "packages/**/*.ts"),
    ]);
  }

  const classes: ClassInfo[] = [];

  for (const sourceFile of project.getSourceFiles()) {
    const fp = sourceFile.getFilePath();
    if (fp.includes("node_modules")) continue;
    if (fp.includes("/dist/") || fp.includes("/.next/")) continue;
    if (fp.endsWith(".spec.ts") || fp.endsWith(".test.ts")) continue;

    for (const cls of sourceFile.getClasses()) {
      const info = analyzeClass(cls);
      if (info) classes.push(info);
    }
  }

  return { classes };
}

function analyzeClass(cls: ClassDeclaration): ClassInfo | null {
  const name = cls.getName();
  if (!name) return null;

  const decorators = cls.getDecorators();
  let kind: ClassInfo["kind"] = "unknown";
  let imports: string[] = [];
  let providers: string[] = [];
  let controllers: string[] = [];
  let exportsList: string[] = [];

  for (const dec of decorators) {
    const decName = dec.getName();
    if (decName === "Module") {
      kind = "module";
      const obj = getDecoratorObjectArg(dec);
      if (obj) {
        imports = readArrayProp(obj, "imports");
        providers = readArrayProp(obj, "providers");
        controllers = readArrayProp(obj, "controllers");
        exportsList = readArrayProp(obj, "exports");
      }
    } else if (decName === "Controller") {
      kind = "controller";
    } else if (decName === "Injectable") {
      kind = "injectable";
    }
  }

  if (kind === "unknown") return null;

  const ctor = cls.getConstructors()[0];
  const injects: string[] = [];
  if (ctor) {
    for (const param of ctor.getParameters()) {
      const typeNode = param.getTypeNode();
      if (typeNode) injects.push(typeNode.getText());
    }
  }

  const methods: MethodInfo[] = [];
  for (const m of cls.getMethods()) {
    const mDecs = m.getDecorators();
    let httpMethod: string | undefined;
    let route: string | undefined;
    for (const d of mDecs) {
      const dn = d.getName();
      if (HTTP_DECORATORS.has(dn)) {
        httpMethod = dn.toUpperCase();
        const arg = d.getArguments()[0];
        if (arg) route = stripQuotes(arg.getText());
      }
    }
    methods.push({
      name: m.getName(),
      httpMethod,
      route,
      filePath: cls.getSourceFile().getFilePath(),
      line: m.getStartLineNumber(),
    });
  }

  return {
    name,
    kind,
    filePath: cls.getSourceFile().getFilePath(),
    line: cls.getStartLineNumber(),
    methods,
    injects,
    imports,
    providers,
    controllers,
    exports: exportsList,
  };
}

function getDecoratorObjectArg(dec: Decorator): ObjectLiteralExpression | null {
  const args = dec.getArguments();
  if (args.length === 0) return null;
  const first = args[0];
  if (first.getKind() === SyntaxKind.ObjectLiteralExpression) {
    return first as ObjectLiteralExpression;
  }
  return null;
}

function readArrayProp(obj: ObjectLiteralExpression, propName: string): string[] {
  const prop = obj.getProperty(propName);
  if (!prop) return [];
  const initializer = prop.getKind() === SyntaxKind.PropertyAssignment
    ? (prop as any).getInitializer?.()
    : null;
  if (!initializer) return [];
  if (initializer.getKind() !== SyntaxKind.ArrayLiteralExpression) return [];
  const arr = initializer as ArrayLiteralExpression;
  return arr.getElements().map((el) => {
    const text = el.getText();
    return text.replace(/\([^)]*\)/g, "").trim();
  });
}

function stripQuotes(s: string): string {
  return s.replace(/^['"`]|['"`]$/g, "");
}
