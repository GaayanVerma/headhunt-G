import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const squash = (value: string): string => value.toLowerCase().replace(/[\s._\-/]/g, "");

const TECH_ALIASES: Record<string, readonly string[]> = {
  react: ["reactjs"],
  "react native": ["rn"],
  nextjs: ["next"],
  nodejs: ["node"],
  vuejs: ["vue"],
  angular: ["angularjs"],
  express: ["expressjs"],
  tailwindcss: ["tailwind"],
  javascript: ["js"],
  typescript: ["ts"],
  python: ["py"],
  golang: ["go"],
  "c++": ["cpp"],
  "c#": ["csharp"],
  ".net": ["dotnet"],
  kubernetes: ["k8s", "kube"],
  docker: ["dockerize"],
  postgresql: ["postgres", "psql"],
  mongodb: ["mongo"],
  aws: ["amazon web services"],
  gcp: ["google cloud", "google cloud platform"],
  azure: ["microsoft azure"],
  graphql: ["gql"],
  "rest api": ["rest", "restful", "restful api"],
  "ci/cd": ["cicd", "continuous integration"],
  "machine learning": ["ml"],
  html: ["html5"],
  css: ["css3"],
};

const CANONICAL_BY_ALIAS = new Map<string, string>(
  Object.entries(TECH_ALIASES).flatMap(([canonical, aliases]) =>
    aliases.map((alias) => [squash(alias), squash(canonical)] as const),
  ),
);

export const techKey = (value: string): string => {
  const key = squash(value);
  return CANONICAL_BY_ALIAS.get(key) ?? key;
}
