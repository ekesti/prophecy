+++
cover = "/vault.webp"
title = "快速开始"
nav_title = "快速开始"
description = "在几分钟内创建、校验并构建一个零代码的 Prophecy Comark 文档站。"
badge = "指南"
+++

# 快速开始

只要在 `[site]` 中声明 `preset = "docs"`、为文档集设置 `preset = "docs"`，或在单个页面 Frontmatter 中写入 `layout = "docs"`，Prophecy 就会自动启用文档预设。你只需维护 TOML 与 Markdown，Prophecy 会在后台生成完整的 SvelteKit 工作区。

::callout
+++
type = "note"
title = "环境要求"
+++
Prophecy 基于 **Bun >= 1.4.2** 运行，并将文档编写、语法高亮与静态预渲染所需的全部依赖封装在 `@ekesti/prophecy` 中。
::

## 创建零代码文档站

:::steps
::step{title="声明 package.json"}
新建站点包，并在 `devDependencies` 中仅依赖 `@ekesti/prophecy`，无需 `src/`、`vite.config.ts` 或 `tsconfig.json`。

```json [package.json] vars
{
  "name": "@ekesti/docs",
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

::step{title="配置 prophecy.toml"}
声明 `prophecy = 1`、站点标题与描述、语言列表、顶部导航、仓库信息（用于编辑链接）、主题模式以及版本列表。

```toml [prophecy.toml]
prophecy = 1

[site]
id = "prophecy-docs"
title = { en = "Prophecy Docs", zh-Hans = "Prophecy 文档" }

[i18n]
default = "en"
locales = ["en", "zh-Hans"]

[theme]
scheme = "auto"
```

::

::step{title="定义文档集"}
添加 `content/guides.toml` 并设置 `preset = "docs"`，可通过 `[order]` 表固定侧边栏顺序。

```toml [content/guides.toml]
preset = "docs"
title = { en = "Guides", zh-Hans = "指南" }

[order]
"." = ["authoring", "i18n"]
```

::

::step{title="校验并构建"}
运行 `prophecy check` 校验规范、排序、跨语言文件身份、界面文案与全部 Markdown 正文，随后执行 `prophecy build` 输出静态 HTML。

```bash
bun run check
bun run build
```

::
:::

## 选择常用工作流

:::tabs{group="workflow" label="工作流方式"}
::tab{label="工作区脚本" value="workspace" badge="推荐"}
在工作区根目录使用 Bun filter 调用站点脚本：

```bash
bun run --filter @ekesti/docs dev
bun run --filter @ekesti/docs check
bun run --filter @ekesti/docs build
bun run --filter @ekesti/docs preview
```

::

::tab{label="直接调用 CLI" value="cli"}
直接将站点目录传给 `prophecy` 命令：

```bash
prophecy dev sites/docs --port 4179 --open
prophecy check sites/docs --coverage --strict
prophecy build sites/docs --out build
```

::
:::

## 下一步

继续阅读[使用 Comark 编写内容](./authoring.md)了解 TOML 块级属性与内置组件，或查看[文档集与多语言](./i18n.md)（故意保留英文原稿以演示未翻译回退横幅）。完整规范与命令请参考[规范与 CLI 参考](../reference/index.md)。
