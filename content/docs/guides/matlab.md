---
title: MATLAB 与 Simulink
description: 配置 MATLAB 桥接，用已知结果的短计算验证连通后再运行模型。
---

# MATLAB 与 Simulink

在 Windows 上安装并激活 MATLAB。涉及 Simulink 时，确认相应模块与工具箱有效。当前 Windows 公开包的检测范围为 R2022a 至 R2025a，MATLAB Engine 与 Python 版本组合以设置卡片提示为准。

## 配置与连通验收

1. 打开「设置 → 工业软件」（旧布局为「设置 → 工具」），展开 **MATLAB**，点击「选择 MATLAB 文件夹…」选中版本目录（如 `C:\Program Files\MATLAB\R2023b`）。
2. 按该 MATLAB 版本要求选择兼容的 Python。手动切换 MATLAB 所用 Python 后重启 3Studio。
3. 点击「测试连接」检查 MATLAB Engine 状态。若失败，记录 `engine_error` 详情。
4. 在项目中选用已开启 MATLAB 权限的 Agent，让其通过 MATLAB 计算 `sum([2 4 6])`，并汇报计算结果、执行的软件与工具状态。确认工作过程中确实调用了 MATLAB 工具，且结果为 `12`。

## 运行工程模型

始终从模型副本开始，在指令中写清模型路径、所需模块、仿真时长、输入参数和需要落盘的信号。让 Agent 将数据和图表保存至项目目录，随后打开实际文件核对采样时间、单位和模型版本。MATLAB 工作区变量仅存在于当前会话中。跨会话复核请保存脚本、模型与输出文件。

在支持 Simulink 预览的界面中可查看支持的模型结构与匹配结果，但正式交付前仍须核对 MATLAB 实际运行记录及曲线对应的模型与工况。通用排查见 [连接工业软件](./cae-overview.md)。
