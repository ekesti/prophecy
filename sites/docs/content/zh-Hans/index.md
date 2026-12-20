+++
layout = "docs"
cover = "/outpost.webp"
title = "Prophecy 文档"
description = "由 Prophecy 驱动的零代码 Comark 文档站——典藏级排版、TOML 块级属性、内置搜索与原生多语言支持。"
badge = "v0.2"
+++

# Prophecy 文档

Prophecy 仅凭一份 `prophecy.toml` 规范与一个 Comark Markdown 内容目录，即可生成完整的静态文档站点，全程**零应用代码**——无需 `src/`、无需 `vite.config.ts`，也无需 `tsconfig.json`。

::callout
+++
type = "tip"
title = "零代码文档预设"
+++
整个站点位于 `sites/docs/`，在 `devDependencies` 中仅声明 `@ekesti/prophecy`。Prophecy 自动提供 SvelteKit 壳层、构建期双主题 Limn 代码高亮、按语言懒加载的全文搜索索引、页面 AI 操作，以及全部内置 MDC 组件。
::

## 浏览文档

:::cards{cols=2}
::card{title="快速开始" href="/zh-Hans/guides" badge="入门" description="从一份 prophecy.toml 起步，在几分钟内完成零代码文档站的校验与静态构建。"}
::
::card{title="使用 Comark 编写内容" href="/zh-Hans/guides/authoring" description="探索 TOML Frontmatter、结构化 TOML 块级属性、代码高亮标注与 GFM 提示框。"}
::
::card{title="文档集与多语言" href="/zh-Hans/guides/i18n" description="组织多文档集、配置 BCP 47 语言回退链并跟踪翻译覆盖率。"}
::
::card{title="规范、CLI 与组件参考" href="/zh-Hans/reference" description="查阅 prophecy.toml 全量配置项、CLI 子命令标志与内置 MDC 组件。"}
::
:::

## 三份文件即可启动

声明站点规范，为文档集启用 `preset = "docs"`，并在 `package.json` 中接入 `prophecy` 命令：

::code-group

```toml [prophecy.toml]
prophecy = 1

[site]
id = "my-docs"
title = { en = "My Docs", zh-Hans = "我的文档" }
description = { en = "Documentation powered by Prophecy.", zh-Hans = "由 Prophecy 驱动的文档站。" }

[i18n]
default = "en"
locales = ["en", "zh-Hans"]

[theme]
scheme = "auto"
```

```toml [content/guides.toml]
preset = "docs"
title = { en = "Guides", zh-Hans = "指南" }

[order]
"." = ["authoring", "i18n"]
```

```json [package.json] vars
{
  "name": "@example/docs",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "prophecy dev",
    "build": "prophecy build",
    "preview": "prophecy preview",
    "check": "prophecy check --strict"
  },
  "devDependencies": {
    "@ekesti/prophecy": "^{{version}}"
  }
}
```

::

## 核心特性

- **Comark + TOML 块级属性** — 通过 `+++` 块直接向组件传入嵌套表、数组与布尔值，告别脆弱的字符串属性。
- **构建期代码高亮** — [Limn](https://github.com/ekesti/limn) 在构建时完成分词，由 CSS 切换明暗主题，浏览器无需加载高亮器。
- **按语言懒加载搜索** — 按下 :kbd[/] 或 :kbd[⌘] :kbd[K] 即可检索标题与正文，仅按需加载当前语言的搜索分块。
- **原生多语言支持** — 跨语言文件身份校验、`_strings.toml` 界面文案本地化，以及未翻译页面的友好回退横幅。
