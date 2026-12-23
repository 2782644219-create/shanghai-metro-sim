# 测试记录

日期：2026-12-24

## 自动化与静态验证

- node --check routes.js 通过
- node --check sim.js 通过
- node --check app.js 通过
- node --check audio.js 通过
- require('./routes.js') 成功加载 24 个行程方向、599 条站点记录
- 每条路线均可实例化 MetroSim，站点数至少为 2
- 首条路线的模拟器可更新、计算限速和剩余距离
- 将列车定位到每一站中心后执行开门/关门，首条路线 27 个中间站全部完成，状态进入 complete，平均得分 91，成功停靠 27 站
- 本地静态服务 python3 -m http.server 4173 启动成功，curl 返回 HTTP 200

## 代码覆盖的交互路径

- 主菜单、线路选择、方向选择
- 键盘 W/↑、S/↓、Space、R、Esc
- Pointer Events 触控加速、制动和开门按钮
- 速度、限速、剩余距离、里程、运行时间和进站提示
- 早停、晚停、越站、超速、急刹车、无效开门提示
- 每站评分弹窗、关门继续、终点结算、重新开始和返回主菜单
- Canvas DPR 自适应和响应式布局
- Web Audio 菜单音乐、驾驶循环、提示音、制动、车门、评分与结算反馈

## 浏览器工具限制

当前工作环境没有 Chromium、Firefox、Playwright、Puppeteer 或截图工具。已完成静态服务和 Node 核心逻辑验证，未伪造浏览器截图或声学测量结果。页面设计按桌面、竖屏和触控断点编写，后续若接入真实浏览器可继续做截图回归。

