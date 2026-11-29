// 덱용 셰이더 진입점 — @figma/expressive-components 의 ShaderFill 로 Figma "Liquid Metal" 셰이더를 그린다.
// 빌드: (이 폴더에서) npm i @figma/expressive-components@0.2.0 react@19 react-dom@19 esbuild
//       npx esbuild entry.js --bundle --minify --format=iife --outfile=../vendor/nocta-shader.js
// 사용: NoctaShader.mount(element, params) → { update(params), unmount() }
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { ShaderFill } from "@figma/expressive-components";
import { setup, render, manifest } from "./liquid-metal.js";

window.NoctaShader = {
  supported: !!navigator.gpu,
  mount(el, params) {
    const root = createRoot(el);
    const draw = p => root.render(createElement(ShaderFill, {
      shader: { setup, render, params: p, manifest },
      style: { position: "absolute", inset: 0 },
    }));
    draw(params);
    return { update: draw, unmount: () => root.unmount() };
  },
};
