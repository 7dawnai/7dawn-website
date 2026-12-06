---
title: 下载与安装
description: 按电脑平台下载 3Studio，核对安装包、发布清单与构建号。
---

# 下载与安装

截至 2026 年 12 月 6 日，Windows x64 与 Apple 芯片 Mac 的公开安装包产品版本同为 `0.1.0`，但对应构建与界面布局不同。对照教程或提交问题时，请同时记录平台与构建号。

| 平台 | 公开安装包 | 发布清单 |
| --- | --- | --- |
| Windows x64 | [下载 EXE](https://3studio.7dawn.ai/desktop/windows-x64/0.1.0-453ced101585/3studio-setup.exe) · `453ced101585` | [Windows x64 清单](https://3studio.7dawn.ai/desktop/windows-x64/latest.json) |
| Apple 芯片 Mac | [下载 PKG](https://3studio.7dawn.ai/desktop/darwin-arm64/0.1.0-7ce37a939dea/3studio-setup.pkg) · `7ce37a939dea` | [Apple 芯片 Mac 清单](https://3studio.7dawn.ai/desktop/darwin-arm64/latest.json) |

使用 Mac 时，先在「关于本机」确认芯片类型。上表 PKG 适用于 Apple 芯片。截至上述日期，未在公开渠道查到 Intel Mac 安装包。如需组织内部分发，请联系管理员。

## Windows x64

下载 EXE 安装包并按向导安装，完成后从「开始」菜单打开 3Studio。若公司安全策略拦截安装，请把安装包地址、构建号与拦截提示交给管理员按内部流程处理。

## Apple 芯片 Mac

打开 PKG 安装包并按向导安装，应用路径为 `/Applications/3Studio.app`，完成后从「应用程序」启动。若系统安全策略阻止安装，请联系组织管理员处理。

## 核对版本与下载完整性

各平台的发布清单（`latest.json`）提供 `versionId`、安装包相对地址 `installerPath`、文件大小和 SHA-256 校验值。核对下载文件或查看是否有新公开版本时，以对应平台的发布清单为准。组织统一发包时，按管理员指定的版本和升级方式执行。

安装完成后，先前往 [模型、主题与通知](./guides/settings.md) 完成模型配置。需要调用本机建模与仿真软件时，再继续 [连接工业软件](./guides/cae-overview.md)。
