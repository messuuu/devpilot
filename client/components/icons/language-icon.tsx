import type { ComponentPropsWithoutRef } from "react";
import type { IconType } from "react-icons";
import { FaJava } from "react-icons/fa";
import { FiCode } from "react-icons/fi";
import {
  SiC, SiClojure, SiCplusplus, SiCrystal, SiCss, SiDart, SiDocker,
  SiElixir, SiErlang, SiFsharp, SiGnubash, SiGo, SiGraphql, SiHaskell,
  SiHtml5, SiJavascript, SiJson, SiKotlin, SiLua, SiPerl, SiPhp,
  SiPython, SiR, SiReact, SiRuby, SiRust, SiScala, SiSvelte, SiSwift,
  SiTypescript, SiVuedotjs, SiWebassembly, SiYaml, SiZig,
} from "react-icons/si";

import { cn } from "@/lib/utils";

type LanguageConfig = {
  Icon: IconType;
  bg: string;
  iconClass: string;
};

// Lowercase keys allow both "JavaScript" and "javascript" from API responses.
const LANGUAGE_MAP: Record<string, LanguageConfig> = {
  javascript: { Icon: SiJavascript, bg: "bg-[#F7DF1E]", iconClass: "text-[#323330]" },
  typescript: { Icon: SiTypescript, bg: "bg-[#3178C6]", iconClass: "text-white" },
  java: { Icon: FaJava, bg: "bg-[#B33B20]", iconClass: "text-white" },
  python: { Icon: SiPython, bg: "bg-[#3776AB]", iconClass: "text-white" },
  c: { Icon: SiC, bg: "bg-[#A8B9CC]", iconClass: "text-[#172B4D]" },
  "c++": { Icon: SiCplusplus, bg: "bg-[#00599C]", iconClass: "text-white" },
  clojure: { Icon: SiClojure, bg: "bg-[#5881D8]", iconClass: "text-white" },
  crystal: { Icon: SiCrystal, bg: "bg-[#222222]", iconClass: "text-white" },
  css: { Icon: SiCss, bg: "bg-[#663399]", iconClass: "text-white" },
  dart: { Icon: SiDart, bg: "bg-[#0175C2]", iconClass: "text-white" },
  dockerfile: { Icon: SiDocker, bg: "bg-[#086DD7]", iconClass: "text-white" },
  elixir: { Icon: SiElixir, bg: "bg-[#4B275F]", iconClass: "text-white" },
  erlang: { Icon: SiErlang, bg: "bg-[#A90533]", iconClass: "text-white" },
  "f#": { Icon: SiFsharp, bg: "bg-[#378BBA]", iconClass: "text-white" },
  shell: { Icon: SiGnubash, bg: "bg-[#293137]", iconClass: "text-white" },
  go: { Icon: SiGo, bg: "bg-[#00ADD8]", iconClass: "text-[#002D38]" },
  graphql: { Icon: SiGraphql, bg: "bg-[#E10098]", iconClass: "text-white" },
  haskell: { Icon: SiHaskell, bg: "bg-[#5D4F85]", iconClass: "text-white" },
  html: { Icon: SiHtml5, bg: "bg-[#C43E1C]", iconClass: "text-white" },
  json: { Icon: SiJson, bg: "bg-[#333333]", iconClass: "text-white" },
  kotlin: { Icon: SiKotlin, bg: "bg-[#7F52FF]", iconClass: "text-white" },
  lua: { Icon: SiLua, bg: "bg-[#000080]", iconClass: "text-white" },
  perl: { Icon: SiPerl, bg: "bg-[#39457E]", iconClass: "text-white" },
  php: { Icon: SiPhp, bg: "bg-[#626998]", iconClass: "text-white" },
  r: { Icon: SiR, bg: "bg-[#276DC3]", iconClass: "text-white" },
  react: { Icon: SiReact, bg: "bg-[#20232A]", iconClass: "text-[#61DAFB]" },
  ruby: { Icon: SiRuby, bg: "bg-[#CC342D]", iconClass: "text-white" },
  rust: { Icon: SiRust, bg: "bg-[#33231C]", iconClass: "text-white" },
  scala: { Icon: SiScala, bg: "bg-[#DC322F]", iconClass: "text-white" },
  svelte: { Icon: SiSvelte, bg: "bg-[#C93200]", iconClass: "text-white" },
  swift: { Icon: SiSwift, bg: "bg-[#BF3D27]", iconClass: "text-white" },
  vue: { Icon: SiVuedotjs, bg: "bg-[#34495E]", iconClass: "text-[#41B883]" },
  webassembly: { Icon: SiWebassembly, bg: "bg-[#654FF0]", iconClass: "text-white" },
  yaml: { Icon: SiYaml, bg: "bg-[#CB171E]", iconClass: "text-white" },
  zig: { Icon: SiZig, bg: "bg-[#F7A41D]", iconClass: "text-[#292014]" },
};

const ALIASES: Record<string, string> = {
  js: "javascript", ts: "typescript", py: "python", cpp: "c++",
  fsharp: "f#", bash: "shell", sh: "shell", docker: "dockerfile",
  golang: "go", html5: "html", css3: "css", yml: "yaml",
  jsx: "react", tsx: "react", "vue.js": "vue", wasm: "webassembly",
};

const FALLBACK: LanguageConfig = {
  Icon: FiCode,
  bg: "bg-muted",
  iconClass: "text-muted-foreground",
};

type LanguageIconProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  language?: string | null;
  iconClassName?: string;
};

export function LanguageIcon({
  language,
  className,
  iconClassName,
  ...props
}: LanguageIconProps) {
  const name = language?.trim() || "Unknown language";
  const key = name.toLowerCase();
  const resolvedKey = Object.hasOwn(ALIASES, key) ? ALIASES[key] : key;
  const config = Object.hasOwn(LANGUAGE_MAP, resolvedKey)
    ? LANGUAGE_MAP[resolvedKey]
    : FALLBACK;
  const { Icon, bg, iconClass } = config;

  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-md", bg, className)}
      {...props}
    >
      <Icon aria-hidden="true" className={cn("size-4", iconClass, iconClassName)} />
    </span>
  );
}
