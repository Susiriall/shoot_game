# 贡献指南

感谢您对射击游戏项目的关注！我们欢迎各种形式的贡献。

## 如何贡献

### 报告 Bug

如果您发现了 bug，请创建一个 issue 并包含以下信息：

- **Bug 描述**：清晰简洁地描述问题
- **重现步骤**：详细的重现步骤
- **预期行为**：您期望发生什么
- **实际行为**：实际发生了什么
- **环境信息**：
  - 操作系统
  - 浏览器版本
  - Node.js 版本（如果相关）
- **截图**：如果适用，添加截图帮助解释问题

### 建议新功能

我们欢迎新功能建议！请创建一个 issue 并包含：

- **功能描述**：详细描述建议的功能
- **使用场景**：解释为什么需要这个功能
- **可能的实现方案**：如果有想法，请分享

### 提交代码

1. **Fork 项目**
   ```bash
   git clone https://github.com/your-username/shoot-game.git
   ```

2. **创建功能分支**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **进行更改**
   - 遵循现有的代码风格
   - 添加必要的注释
   - 确保代码可以正常运行

4. **测试更改**
   - 在本地测试您的更改
   - 确保没有破坏现有功能
   - 测试多人模式（如果相关）

5. **提交更改**
   ```bash
   git add .
   git commit -m "Add: 简洁描述您的更改"
   ```

6. **推送到您的 Fork**
   ```bash
   git push origin feature/your-feature-name
   ```

7. **创建 Pull Request**
   - 提供清晰的 PR 标题和描述
   - 解释您的更改内容和原因
   - 链接相关的 issues

## 代码规范

### JavaScript 风格

- 使用 ES6+ 语法
- 使用 camelCase 命名变量和函数
- 使用 PascalCase 命名类
- 使用有意义的变量名
- 添加适当的注释

```javascript
// 好的例子
class PlayerManager {
    constructor(gameWorld) {
        this.gameWorld = gameWorld;
        this.players = new Map();
    }
    
    /**
     * 添加新玩家到游戏世界
     * @param {Object} playerData - 玩家数据
     * @returns {Player} 创建的玩家实例
     */
    addPlayer(playerData) {
        // 实现逻辑...
    }
}
```

### 文件组织

- 每个类一个文件
- 相关功能放在同一目录
- 使用描述性的文件名
- 保持文件大小合理（通常 < 500 行）

### 提交信息格式

使用以下格式的提交信息：

```
类型: 简短描述

详细描述（如果需要）

- 具体更改1
- 具体更改2
```

类型包括：
- `Add`: 新功能
- `Fix`: Bug 修复
- `Update`: 更新现有功能
- `Remove`: 删除功能
- `Refactor`: 代码重构
- `Docs`: 文档更改
- `Style`: 代码格式更改

## 开发环境设置

1. **安装依赖**
   ```bash
   # 服务器依赖
   cd server
   npm install
   
   # 返回根目录
   cd ..
   ```

2. **启动开发环境**
   ```bash
   # 启动 WebSocket 服务器
   cd server
   npm run dev
   
   # 新终端，启动客户端
   cd ..
   python3 -m http.server 8000
   ```

3. **访问开发版本**
   打开 `http://localhost:8000`

## 测试

### 手动测试清单

在提交 PR 之前，请确保：

- [ ] 游戏可以正常启动
- [ ] 单人模式功能正常
- [ ] 多人模式连接正常（如果修改了相关代码）
- [ ] 所有控制按键响应正常
- [ ] 音效系统工作正常
- [ ] 用户界面显示正确
- [ ] 在不同浏览器中测试（Chrome, Firefox, Safari）

### 性能测试

- 检查内存使用情况
- 确保帧率稳定
- 测试长时间游戏的稳定性

## 代码审查

所有的 Pull Request 都会经过代码审查。审查者会检查：

- 代码质量和风格
- 功能正确性
- 性能影响
- 安全性考虑
- 文档完整性

## 社区准则

- 保持友善和专业
- 尊重不同的观点和经验水平
- 提供建设性的反馈
- 帮助新贡献者

## 获得帮助

如果您需要帮助：

- 查看现有的 [Issues](https://github.com/your-username/shoot-game/issues)
- 在 [Discussions](https://github.com/your-username/shoot-game/discussions) 中提问
- 查看项目文档和代码注释

## 认可贡献者

我们会在 README.md 中认可所有贡献者的努力。

感谢您的贡献！🎮✨